/** The wake in ink over the water, with the same pale tone as the foam round a ship. */
import style from "../../../data/block-style.json" with { type: "json" };
import type { Dash } from "./index.ts";

export function drawWakes(x: CanvasRenderingContext2D, dashes: readonly Dash[], px: (x: number, y: number, z: number) => [number, number], u: number, dim: number, ink: string): void {
  x.lineCap = "round";
  for (const { p, alpha, wide } of dashes) {
    x.strokeStyle = `rgba(${ink}, ${(style.campaign.wake.strength * alpha * dim).toFixed(4)})`;
    x.lineWidth = wide * u;
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(...px(a, b, 1)) : x.moveTo(...px(a, b, 1))));
    x.stroke();
  }
}
