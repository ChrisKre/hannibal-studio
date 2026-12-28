/** The page of probe.ts: draws the same frames of a scene, pass after pass, and sends their pixels. */
import { momentOf } from "../../src/scene/model.ts";
import { drawFrame } from "../../src/web/frame.ts";
import { UNITS } from "../../src/web/ground.ts";
import { loadScene } from "../../src/web/scene-load.ts";

const hex = async (data: BufferSource) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].slice(0, 6).map((b) => b.toString(16).padStart(2, "0")).join("");

async function main(): Promise<void> {
  const q = new URLSearchParams(location.search);
  const n = (k: string) => Number(q.get(k));
  const [W, H] = [n("w"), n("h")];
  const off = (q.get("off") ?? "").split(",").filter(Boolean);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [W, H];
  document.body.append(canvas);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const { scene, assets } = await loadScene(q.get("scene")!);
  // The renderer's insides, which are private to TypeScript only: a probe may look.
  // deno-lint-ignore no-explicit-any
  const r = (assets.blocks as any).r;
  let plan = "";
  const draw = r.draw.bind(r);
  r.draw = (p: Record<string, unknown> & { camps: { soil: unknown[]; smoke: unknown[]; flames: unknown[]; parts: unknown[] }; blocks: unknown[]; props: unknown[] }, ...rest: unknown[]) => {
    plan = JSON.stringify(p);
    const camps = { ...p.camps };
    for (const k of ["soil", "smoke", "flames", "parts"] as const) if (off.includes(k)) camps[k] = [];
    draw({ ...p, camps, blocks: off.includes("blocks") ? [] : p.blocks, props: off.includes("props") ? [] : p.props }, ...rest);
  };
  if (off.includes("shadow")) r.sun.castShadow = false;
  if (off.includes("woods")) for (const m of [...r.woods, ...r.thin]) m.visible = false;
  // A card that rounds a hair differently, made on purpose: the picture must hardly notice.
  if (off.includes("nudge")) {
    const { post, hollow } = r;
    for (const m of [post, hollow]) m.vertexShader = m.vertexShader.replace("v=uv;", "v=uv*1.0000002;"), (m.fragmentShader = m.fragmentShader.replace("v=q*px;", "v=q*px*1.0000002;").replace("*px,f=", "*px*1.0000002,f="));
  }
  await fetch("/drawer", { method: "POST", body: assets.blocks.drawer });
  for (let pass = 0; pass < n("passes"); pass++)
    for (let k = 0; k < n("count"); k++) {
      drawFrame(ctx, assets, scene, momentOf(scene, (n("first") + k) / 30), Math.min(W, H) / UNITS);
      const pixels = ctx.getImageData(0, 0, W, H).data;
      const about = `pass=${pass}&k=${k}&plan=${await hex(new TextEncoder().encode(plan))}`;
      const a = await fetch(`/pixels?${about}`, { method: "POST", body: new Blob([pixels]) });
      if (!a.ok) throw new Error(await a.text());
    }
  await fetch("/over", { method: "POST" });
}
main().catch((e: Error) => fetch("/fail", { method: "POST", body: String(e?.stack ?? e) }));
