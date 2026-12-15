/**
 * The voices the studio can speak with (#116): free German voices for the Piper engine, run inside the studio by
 * sherpa-onnx. Each comes from a recorded, hashed download; each licence allows videos that earn money (decided 5 Dec).
 * The owner's pick is `content/voice/voice.json`.
 */

export interface Voice {
  id: string;
  /** How the samples page names it. */
  name: string;
  speaker: "Mann" | "Frau";
  /** The Piper model file inside the archive, without `.onnx`. */
  model: string;
  /** Speaker id inside the model (thorsten_emotional has eight, one per mood). */
  sid: number;
  url: string;
  sha256: string;
  licence: string;
  /** What the video's credits must say, if anything. */
  credit?: string;
}

const RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models";
const M_AILABS = "M-AILABS Speech Dataset (BSD-style licence: any use, commercial included, with its copyright notice)";
const M_AILABS_CREDIT = "Stimme trainiert auf dem M-AILABS Speech Dataset, © 2017-2019 M-AILABS";

export const VOICES: Voice[] = [
  {
    id: "thorsten-calm",
    name: "Thorsten (ruhig)",
    speaker: "Mann",
    model: "de_DE-thorsten_emotional-medium",
    sid: 4, // "neutral"
    url: `${RELEASE}/vits-piper-de_DE-thorsten_emotional-medium.tar.bz2`,
    sha256: "4e55e6c7ba21700b6fb71e9544e1615bb348f74114799d23395826fdb33ee6f7",
    licence: "CC0 (Thorsten-Voice dataset); Piper model and engine MIT",
  },
  {
    id: "thorsten-high",
    name: "Thorsten (hoch)",
    speaker: "Mann",
    model: "de_DE-thorsten-high",
    sid: 0,
    url: `${RELEASE}/vits-piper-de_DE-thorsten-high.tar.bz2`,
    sha256: "dd4ed1b0d42c30a1a4862fc2b243e8044d52b8889c9ff3d1e99e92028888bc4a",
    licence: "CC0 (Thorsten-Voice dataset); Piper model and engine MIT",
  },
  {
    id: "eva",
    name: "Eva",
    speaker: "Frau",
    model: "de_DE-eva_k-x_low",
    sid: 0,
    url: `${RELEASE}/vits-piper-de_DE-eva_k-x_low.tar.bz2`,
    sha256: "daec8658456d8e5ec714972f2e5a71f8a84d58b974db396f4eaeace0df06455a",
    licence: M_AILABS,
    credit: M_AILABS_CREDIT,
  },
  {
    id: "karlsson",
    name: "Karlsson",
    speaker: "Mann",
    model: "de_DE-karlsson-low",
    sid: 0,
    url: `${RELEASE}/vits-piper-de_DE-karlsson-low.tar.bz2`,
    sha256: "5ba231af059746ac2052c9b7d7eaf116e07003dc6948066ab4f40951dca260af",
    licence: M_AILABS,
    credit: M_AILABS_CREDIT,
  },
  {
    id: "kerstin",
    name: "Kerstin",
    speaker: "Frau",
    model: "de_DE-kerstin-low",
    sid: 0,
    url: `${RELEASE}/vits-piper-de_DE-kerstin-low.tar.bz2`,
    sha256: "4bfe121d5f690a3b87acecd7ae1e70b48f4589ce6ae9f45a1809e6eb19fad97b",
    licence: "CC0 (dataset-voice-kerstin); Piper model and engine MIT",
  },
];

export const voiceById = (id: string): Voice => {
  const v = VOICES.find((x) => x.id === id);
  if (!v) throw new Error(`no voice "${id}": ${VOICES.map((x) => x.id).join(", ")}`);
  return v;
};

/**
 * Engine settings. Piper adds random noise to the sound and to the length of each sound; with both near zero the
 * same words give the same lengths on every run, and the speech is as clear (a speech recogniser misheard 7% of the
 * sample's words at zero noise, 9% at Piper's defaults 0.667 and 0.8, 15 Dec). Zero itself is read by the engine as
 * "use the model's default", so the smallest step above it stands for zero.
 */
export const SETTINGS = { speed: 0.8, noise: 1e-6, noise_w: 1e-6 };
