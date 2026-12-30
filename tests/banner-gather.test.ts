import assert from "node:assert/strict";
import test from "node:test";
import { gather } from "../src/kits/banner/gather.ts";
import { BANNER, COMMANDERS, type LeaderStand, leaderWide } from "../src/kits/banner/index.ts";

const WIDE = 600_000;
const LEAN = 0.8;
const stand = (person: string, x: number, large = 1, y = 0): LeaderStand => ({ of: `${person}/0`, person, name: COMMANDERS[person]!.name, number: "", x, y, z: 0, side: leaderWide(large) * WIDE, alpha: 1, large, go: 0 });
const now = (...list: LeaderStand[]) => gather(list, WIDE, LEAN, () => 0);

test("Banners: commanders of one side at one place share a pole, whoever the scene names first on top", () => {
  const [h, m, o] = now(stand("hannibal", 0), stand("mago", 9000, 0), stand("hanno", -9000, 0));
  assert.equal(h!.x, 0);
  assert.equal(h!.shared, undefined);
  for (const q of [m!, o!]) assert.deepEqual([q.x, q.shared], [0, 1]);
  assert.ok(h!.lift! > 0, "the pole grows");
  assert.ok(m!.lift! - o!.lift! > 1.5 * m!.side, "one pennant hangs clear of the other");
});

test("Banners: far apart, or alone, nothing changes", () => {
  const list = [stand("hannibal", 0), stand("publius-scipio", 200_000), stand("mago", -200_000, 0)];
  for (const [i, q] of now(...list).entries()) assert.deepEqual([q.x, q.y, q.side, q.lift ?? 0, q.tilt ?? 0, q.shared ?? 0], [list[i]!.x, 0, list[i]!.side, 0, 0, 0]);
  assert.deepEqual(now(list[0]!), [list[0]]);
});

test("Banners: enemies at one place step apart and lean apart, Rome to the left", () => {
  for (const pair of [["hannibal", "publius-scipio"], ["publius-scipio", "hannibal"]] as const) {
    const out = now(stand(pair[0], 0), stand(pair[1], 0));
    const [r, c] = [out.find((q) => q.person === "publius-scipio")!, out.find((q) => q.person === "hannibal")!];
    assert.ok(c.x - r.x > 0.75 * (BANNER.right + BANNER.left) * r.side, `${c.x - r.x}`);
    assert.ok(r.tilt! > 0.1 && c.tilt! < -0.1);
  }
});

test("Banners: whom the story is about keeps his own pole beside a small one", () => {
  const [h, m] = now(stand("hannibal", 0, 0), stand("mago", 9000, 1));
  assert.equal(m!.shared ?? 0, 0);
  assert.ok(m!.x - h!.x >= 0.99 * (h!.side * BANNER.right + m!.side * BANNER.left));
});

test("Banners: whoever walks past others never makes a flag jump", () => {
  const steps = 1500;
  for (const who of ["mago", "fabius"]) {
    let last: LeaderStand[] | null = null;
    for (let i = 0; i <= steps; i++) {
      const list = now(stand("hannibal", 0), stand("publius-scipio", 90_000), stand(who, -200_000 + (500_000 * i) / steps, 0));
      if (last) for (const [k, q] of list.entries()) {
        // One step is a third of a kilometre; a flag may hurry past, but not leap.
        for (const f of ["x", "y", "lift", "side"] as const) assert.ok(Math.abs((q[f] ?? 0) - (last[k]![f] ?? 0)) < 0.012 * WIDE, `${who}, ${q.person}, ${f} at step ${i}: ${last[k]![f]} to ${q[f]}`);
        assert.ok(Math.abs((q.tilt ?? 0) - (last[k]!.tilt ?? 0)) < 0.03);
      }
      last = list;
    }
  }
});
