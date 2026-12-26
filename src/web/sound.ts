/**
 * The scene's sound in the preview and the editor (#334): voice, sound and music played in step with the picture, from
 * the same stems as the master (src/sound/render.ts, served at /sound/). Playing starts the three stems at the slider's
 * second; dragging the slider plays a short snippet at the second; each track can be muted; the music take can be
 * switched to hear the others. Until the real voice, cues and music exist the stems are placeholders, and the bar says so.
 */
type Track = "voice" | "sound" | "music";
const TRACKS: Track[] = ["voice", "sound", "music"];
const NAMES: Record<Track, string> = { voice: "Stimme", sound: "Geräusche", music: "Musik" };
/** How long a scrub plays, and how often at most. */
const SNIPPET = 0.25;
const SCRUB_EVERY = 90;

interface Plan {
  take: string;
  take_from: string;
  placeholders: Track[];
  seconds: number;
}
export interface SoundPlayer {
  /** The controls: mute per track, the music take, and what is still a placeholder. */
  bar: HTMLElement;
  /**
   * Plays from second `t` until stopped or the end. While the stems are still loading the picture runs ahead on its own
   * clock; the sound then joins at the second `at` gives, where the picture is by then (#428).
   */
  play(t: number, at?: () => number): void;
  stop(): void;
  /** A short snippet at second `t`, for dragging the slider; ignored while playing. */
  scrub(t: number): void;
  /** The second the sound is at while it plays (the clock the picture follows), else null. */
  time(): number | null;
  /** Loads the plan and stems again: after the scene changed. */
  reload(): Promise<void>;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

export function soundPlayer(scene: string, say: (text: string) => void = () => {}): SoundPlayer {
  let ctx: AudioContext | null = null;
  const buffers: Partial<Record<Track, AudioBuffer>> = {};
  const gains: Partial<Record<Track, GainNode>> = {};
  const muted = new Set<Track>();
  let take = "";
  let playing: { sources: AudioBufferSourceNode[]; from: number; at: number } | null = null;
  let lastScrub = 0;
  /** Counts play and stop, so a play that waited for the stems does not start after a stop. */
  let asked = 0;
  /** Where the picture is, while something should be heard; null when stopped. */
  let picture: (() => number) | null = null;
  let plan: Plan | null = null;

  const bar = el("span", { class: "sound", style: "display:flex;gap:4px;align-items:center;font:12px system-ui,sans-serif" });
  const buttons = Object.fromEntries(TRACKS.map((t) => [t, el("button", { title: `${NAMES[t]} an oder aus` }, NAMES[t])])) as Record<Track, HTMLButtonElement>;
  const select = el("select", { title: "Welche Musik-Fassung zu hören ist" }) as HTMLSelectElement;
  const note = el("span", { style: "color:#b8a789" });
  bar.append("Ton:", ...TRACKS.map((t) => buttons[t]), select, note);

  const audio = () => {
    ctx ??= new AudioContext();
    for (const t of TRACKS) {
      if (!gains[t]) {
        gains[t] = ctx.createGain();
        gains[t]!.connect(ctx.destination);
      }
      gains[t]!.gain.value = muted.has(t) ? 0 : 1;
    }
    return ctx;
  };
  const showMutes = () => {
    for (const t of TRACKS) {
      buttons[t].classList.toggle("on", !muted.has(t));
      buttons[t].style.textDecoration = muted.has(t) ? "line-through" : "";
      if (gains[t]) gains[t]!.gain.value = muted.has(t) ? 0 : 1;
    }
  };
  for (const t of TRACKS)
    buttons[t].addEventListener("click", () => {
      if (muted.has(t)) muted.delete(t);
      else muted.add(t);
      showMutes();
    });

  const stem = async (track: Track) => {
    const r = await fetch(`/sound/stem?scene=${encodeURIComponent(scene)}&track=${track}${take ? `&take=${encodeURIComponent(take)}` : ""}`);
    if (!r.ok) throw new Error(`${track}: ${r.status} ${await r.text()}`);
    buffers[track] = await audio().decodeAudioData(await r.arrayBuffer());
  };
  const load = async (tracks: Track[] = TRACKS) => {
    say("Ton wird gerechnet …");
    const r = await fetch(`/sound/plan?scene=${encodeURIComponent(scene)}${take ? `&take=${encodeURIComponent(take)}` : ""}`);
    if (!r.ok) throw new Error(`/sound/plan: ${r.status} ${await r.text()}`);
    const body = (await r.json()) as { plan: Plan; takes: { id: string; de: string; what: string }[] };
    // An edit that leaves the sound as it is needs no new stems.
    const same = JSON.stringify(body.plan) === JSON.stringify(plan) && tracks.every((t) => buffers[t]);
    plan = body.plan;
    take = plan.take;
    select.replaceChildren(...body.takes.map((x) => el("option", { value: x.id, title: x.what }, `Musik: ${x.de}`)));
    select.value = take;
    select.title = `Gehört wird ${take} (${plan.take_from === "first" ? "die erste Fassung" : plan.take_from === "asked" ? "hier gewählt" : plan.take_from === "picked for this scene" ? "für diese Szene gewählt" : "am häufigsten gewählt"})`;
    note.textContent = plan.placeholders.length ? `Platzhalter: ${plan.placeholders.map((t) => NAMES[t]).join(", ")}` : "";
    if (!same) await Promise.all(tracks.map(stem));
    say("");
  };
  const loaded = (tracks?: Track[]) =>
    load(tracks).catch((e: Error) => {
      note.textContent = "Ton nicht verfügbar";
      say(`Ton: ${e.message}`);
    });
  let ready = loaded();

  const stopNow = () => {
    for (const s of playing?.sources ?? []) {
      try {
        s.stop();
      } catch {
        /* already ended */
      }
    }
    playing = null;
  };
  const start = (t: number, length?: number) => {
    const c = audio();
    void c.resume();
    const sources: AudioBufferSourceNode[] = [];
    const at = c.currentTime + 0.02;
    for (const track of TRACKS) {
      const b = buffers[track];
      if (!b || t >= b.duration) continue;
      const s = c.createBufferSource();
      s.buffer = b;
      if (length) {
        // A snippet fades in and out, so it does not click.
        const g = c.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(1, at + 0.02);
        g.gain.setValueAtTime(1, at + length - 0.04);
        g.gain.linearRampToValueAtTime(0, at + length);
        s.connect(g).connect(gains[track]!);
        s.start(at, t, length);
      } else {
        s.connect(gains[track]!);
        s.start(at, t);
      }
      sources.push(s);
    }
    return { sources, from: t, at };
  };

  /** Once the stems are in, joins the picture where it is by then; not if play or stop was pressed meanwhile. */
  const join = () => {
    const mine = asked;
    void ready.then(() => {
      if (mine !== asked || !picture) return;
      // Read before the old sources stop: until then they are the picture's clock.
      const t = picture();
      stopNow();
      playing = start(t);
    });
  };

  select.addEventListener("change", () => {
    take = select.value;
    // Only the music changes with the take; voice and sound stay as they are, and are heard until it is in.
    ready = loaded(["music"]);
    join();
  });

  return {
    bar,
    play(t, at = () => t) {
      stopNow();
      asked++;
      picture = at;
      join();
    },
    stop() {
      asked++;
      picture = null;
      stopNow();
    },
    scrub(t) {
      const now = performance.now();
      if (picture || now - lastScrub < SCRUB_EVERY || !buffers.voice) return;
      lastScrub = now;
      const s = start(t, SNIPPET);
      setTimeout(() => s.sources.forEach((x) => x.disconnect()), (SNIPPET + 0.1) * 1000);
    },
    time() {
      if (!playing || !ctx) return null;
      return Math.max(playing.from, playing.from + ctx.currentTime - playing.at);
    },
    async reload() {
      stopNow();
      ready = loaded();
      join();
      await ready;
    },
  };
}
