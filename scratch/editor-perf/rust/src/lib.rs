//! Throw-away: src/web/land.ts `landPixel`, line for line in f64, to ask whether Rust makes the slow part faster.
#![allow(static_mut_refs)]
type C = [f64; 3];
pub struct Stage { pub w: i32, pub h: i32, pub west: f64, pub north: f64, pub cell: f64, pub top: f64, pub relief: Vec<u8> }

#[inline(always)]
fn hash(x: f64, y: f64, k: i32) -> f64 {
    let (x, y) = (x as i64 as i32 as u32, y as i64 as i32 as u32);
    let mut h = x.wrapping_mul(0x9e3779b1) ^ y.wrapping_mul(0x85ebca77) ^ (k as u32).wrapping_mul(0xc2b2ae3d);
    h = (h ^ (h >> 15)).wrapping_mul(0x2c1b3c6d);
    h = (h ^ (h >> 12)).wrapping_mul(0x297a2d39);
    (h ^ (h >> 15)) as f64 / 4294967296.0
}
#[inline(always)]
fn noise(x: f64, y: f64, cell: f64, k: i32) -> f64 {
    let (u, v) = (x / cell, y / cell);
    let (c, r) = (u.floor(), v.floor());
    let e = |t: f64| t * t * (3.0 - 2.0 * t);
    let (a, b) = (e(u - c), e(v - r));
    (hash(c, r, k) * (1.0 - a) + hash(c + 1.0, r, k) * a) * (1.0 - b) + (hash(c, r + 1.0, k) * (1.0 - a) + hash(c + 1.0, r + 1.0, k) * a) * b
}
fn fbm(x: f64, y: f64, cell: f64, k: i32) -> f64 { 0.55 * noise(x, y, cell, k) + 0.3 * noise(x, y, cell / 2.7, k + 1) + 0.15 * noise(x, y, cell / 7.0, k + 2) }
fn clamp(t: f64) -> f64 { t.max(0.0).min(1.0) }
fn smooth(t: f64) -> f64 { let v = clamp(t); v * v * (3.0 - 2.0 * v) }
fn js_round(x: f64) -> f64 { (x + 0.5).floor() }
impl Stage {
    fn cell_of(&self, x: f64, y: f64) -> i64 {
        let (ix, iy) = (js_round((x - self.west) / self.cell), js_round((self.north - y) / self.cell));
        if ix < 1.0 || iy < 1.0 || ix >= (self.w - 1) as f64 || iy >= (self.h - 1) as f64 { return -1; }
        iy as i64 * self.w as i64 + ix as i64
    }
    #[inline(always)]
    fn z(&self, i: i64) -> f64 { let g = self.relief[(4 * i + 1) as usize] as f64 / 255.0; g * g * self.top }
    fn slope(&self, i: i64) -> f64 { let w = self.w as i64; (self.z(i + 1) - self.z(i - 1)).hypot(self.z(i - w) - self.z(i + w)) / (2.0 * self.cell) }
    fn rel(&self, x: f64, y: f64) -> (f64, f64) {
        let (fx, fy) = ((x - self.west) / self.cell, (self.north - y) / self.cell);
        let (ix, iy) = (fx.floor().max(1.0).min((self.w - 3) as f64), fy.floor().max(1.0).min((self.h - 3) as f64));
        let (a, c) = (clamp(fx - ix), clamp(fy - iy));
        let w = self.w as i64;
        let i = iy as i64 * w + ix as i64;
        let l = |f: &dyn Fn(i64) -> f64| (f(i) * (1.0 - a) + f(i + 1) * a) * (1.0 - c) + (f(i + w) * (1.0 - a) + f(i + w + 1) * a) * c;
        (l(&|j| self.z(j)), l(&|j| self.slope(j)))
    }
    fn forest(&self, x: f64, y: f64) -> f64 {
        let i = self.cell_of(x, y);
        if i < 0 || self.relief[(4 * i + 2) as usize] & 5 != 0 { return 0.0; }
        let z = self.z(i);
        let band = smooth((1950.0 - z) / 250.0) * smooth((1.0 - self.slope(i)) / 0.35) * if z < 450.0 { 0.5 } else { 1.0 };
        let (x, y) = (x / 20.0, y / 20.0);
        let n = fbm(x, y, 90.0, 71) - 0.22 * noise(x, y, 22.0, 75) + (fbm(x, y, 6.0, 77) - 0.5) * 0.25;
        clamp((n * band - 0.33) / 0.06)
    }
}
fn over(o: &mut [f64; 4], c: C, a: f64) { if a <= 0.0 { return; } let k = 1.0 - a; for i in 0..3 { o[i] = c[i] * a + o[i] * k; } o[3] = a + o[3] * k; }
fn track(x: f64, y: f64, cell: f64, s: i32) -> f64 { let n = fbm(x, y, cell, s); let gx = (fbm(x + 8.0, y, cell, s) - n) / 8.0; let gy = (fbm(x, y + 8.0, cell, s) - n) / 8.0; (n - 0.5).abs() / gx.hypot(gy).max(1e-6) }
const KINDS: [C; 5] = [[205., 183., 92.], [147., 160., 62.], [184., 156., 98.], [113., 128., 58.], [215., 196., 110.]];
/// One tile of 512 x 512 pixels: land and hatching, premultiplied, as f32 (the page turns them into pictures).
pub fn tile(s: &Stage, tx: f64, ty: f64, mpp: f64, out: &mut [u8]) {
    let side = 512.0 * mpp;
    let (west, north) = (tx * side, (ty + 1.0) * side);
    let dbl = |v: f64, t: f64| v * 2f64.powf((t / v).log2().ceil().max(0.0));
    let (sz, base) = (dbl(900.0, mpp * 48.0), dbl(18.0, mpp * 2.4));
    let g = sz / 900.0;
    for py in 0..512usize { for px in 0..512usize {
        let (x, y) = (west + (px as f64 + 0.5) * mpp, north - (py as f64 + 0.5) * mpp);
        let (mut land, mut hat) = ([0f64; 4], [0f64; 4]);
        let i = s.cell_of(x, y);
        if i >= 0 && s.relief[(4 * i + 2) as usize] & 7 == 0 {
            let (z, sl) = s.rel(x, y);
            let f = s.forest(x, y);
            let gentle = smooth((0.16 - sl) / 0.1) * smooth((700.0 - z) / 250.0);
            let m = fbm(x, y, 650.0 * g, 311);
            over(&mut land, [222., 206., 104.], clamp((m - 0.55) * 4.0) * 0.6 * gentle);
            over(&mut land, [70., 82., 31.], clamp((0.45 - m) * 4.0) * 0.6 * gentle);
            let wx = x + (noise(x, y, 320.0 * g, 201) - 0.5) * 0.45 * sz;
            let wy = y + (noise(x, y, 320.0 * g, 202) - 0.5) * 0.45 * sz;
            let (gx, gy) = ((wx / sz).floor(), (wy / sz).floor());
            let (mut d1, mut d2, mut id) = (1e12f64, 1e12f64, 0f64);
            for dy in -1..=1 { for dx in -1..=1 {
                let (cx, cy) = (gx + dx as f64, gy + dy as f64);
                let d = (wx - (cx + 0.15 + 0.7 * hash(cx, cy, 291)) * sz).hypot(wy - (cy + 0.15 + 0.7 * hash(cx, cy, 292)) * sz);
                if d < d1 { d2 = d1; d1 = d; id = cx * 7919.0 + cy; } else if d < d2 { d2 = d; }
            } }
            let ff = gentle * (1.0 - f) * smooth((fbm(x, y, 2600.0 * g, 305) - 0.3) / 0.18);
            if ff > 0.01 {
                over(&mut land, KINDS[(hash(id, 1.0, 302) * 5.0) as usize], 0.5 * ff);
                over(&mut land, [60., 58., 25.], clamp(1.0 - (d2 - d1) / 10.0) * 0.25 * ff);
                let th = hash(id, 2.0, 303) * std::f64::consts::PI;
                let per = base * (0.8 + 0.5 * hash(id, 3.0, 304));
                let ph = (x * th.cos() + y * th.sin() + (noise(x, y, 900.0, 306) - 0.5) * 2.0 * base) / per;
                let h = smooth((0.5 + 0.5 * (2.0 * std::f64::consts::PI * ph).sin() - 0.45) / 0.35);
                let k = 1.1 * ff * smooth((per / mpp - 1.6) / 2.0);
                over(&mut hat, [45., 40., 12.], 0.2 * h * k);
                over(&mut hat, [255., 245., 200.], 0.05 * (1.0 - h) * k);
            }
            if hash((x / 7.0).floor(), (y / 7.0).floor(), 321) < (0.04 + 0.1 * fbm(x, y, 400.0, 322)) * 1.2 * gentle { over(&mut land, [62., 72., 28.], 0.55); }
            let d = track(x, y, 5200.0, 331).min(track(x, y, 3800.0, 341) * 1.2);
            let off = (1.0 - f) * smooth((0.22 - sl) / 0.1);
            let e = 5.0 + mpp * 0.6 - d;
            over(&mut land, [90., 74., 42.], 0.35 * smooth((10.0 + mpp - d) / 4.0) * (1.0 - smooth(e / 2.0)) * off);
            over(&mut land, [186., 160., 108.], 0.6 * smooth(e / (2.0 + mpp * 0.4)) * off);
            let fl = clamp(f + 0.3 * (s.forest(x + 60.0, y - 40.0) + s.forest(x - 50.0, y + 50.0)));
            over(&mut land, [52., 60., 26.], fl * 0.7);
        }
        for (n, o) in [(0usize, land), (1, hat)] {
            let k = 4 * (n * 512 * 512 + py * 512 + px);
            if o[3] > 0.0 { for c in 0..3 { out[k + c] = (o[c] / o[3] + 0.5) as u8; } out[k + 3] = (o[3] * 255.0 + 0.5) as u8; } else { out[k..k + 4].fill(0); }
        }
    } }
}
static mut ST: Option<Stage> = None;
static mut OUT: Vec<u8> = Vec::new();
#[no_mangle] pub extern "C" fn stage(w: i32, h: i32, west: f64, north: f64, cell: f64, top: f64) -> *mut u8 { unsafe { ST = Some(Stage { w, h, west, north, cell, top, relief: vec![0; (w * h * 4) as usize] }); OUT = vec![0; 512 * 512 * 8]; ST.as_mut().unwrap().relief.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn paint(tx: f64, ty: f64, mpp: f64) -> *const u8 { unsafe { tile(ST.as_ref().unwrap(), tx, ty, mpp, &mut OUT); OUT.as_ptr() } }
