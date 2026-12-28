/** Trial switches, from the page's address: ux={"edge":1,...}. Trial only. */
export const UX: Record<string, any> = JSON.parse(new URLSearchParams((globalThis as any).location?.search ?? "").get("ux") ?? process_env() ?? "{}");
function process_env(): string | undefined { return (globalThis as any).process?.env?.UX; }
