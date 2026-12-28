/** One element with its attributes and children: what the editor's parts build their page from. */
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
/** A button that does something. */
export const button = (text: string, then: (e: MouseEvent) => void, attrs: Record<string, string> = {}) => {
  const b = el("button", { type: "button", ...attrs }, text);
  b.addEventListener("click", then);
  return b;
};
/** Seconds as a clock: 5:35. */
export const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
