/**
 * How a page of the war book looks: skin under a candle, windows torn into it, ink, gold in relief, and the fire that opens it.
 * Lengths are units of the 1280 × 720 layout, y down. Everything follows from the place and the second; there is no clock and no chance.
 */
export const VERTEX = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }";

/** Goatskin where it is dark and where it is light, burnt, and the ink on it: for the cards and the pages on the map (src/web/block-page.ts). */
export const SKIN = { dark: "vec3(.50, .36, .20)", light: "vec3(.93, .81, .58)", burnt: "vec3(.12, .065, .035)", ink: "vec3(.10, .050, .022)" };

const NOISE = /* glsl */ `
precision highp float;
varying vec2 v;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= .5; }
  return s;
}
/** Embers to flame, k from 0 to 1. */
vec3 fire(float k) { return vec3(1.7 * smoothstep(0., .35, k), 1.15 * smoothstep(.2, .8, k), .75 * smoothstep(.6, 1., k)); }
float light(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
`;

/**
 * The page. `box` is a window (middle, half its size), `lie` where the map lies behind it (corner, size), `how` its ink
 * (strength, 0 for a picture in colour), how far it is torn open (1 = to its box), how far the colour has run into the ink
 * (0 to 1), and by how many units it is larger than its box; `from` is where the colour starts.
 */
export const PAGE = /* glsl */ `${NOISE}
uniform vec2 size, seed, lamp;
uniform sampler2D map[2], paint, relief, arrival;
uniform float t, black, pixel, laurel;
uniform vec4 box[2], lie[2], how[2];
uniform vec2 from[2];
vec2 p;
float edge, inked, wet;
vec3 land;

/** Strokes of a pen, closer where the picture is dark (on black pages: where it is light). */
float strokes(float tone, vec2 q) {
  float d = black > .5 ? smoothstep(.10, .80, tone) : 1. - smoothstep(.06, .72, tone);
  vec2 w = q + 1.6 * vec2(noise(q / 19.), noise(q / 19. + 9.));
  float one = abs(fract((w.x + w.y * .55) / 5.2) - .5) * 2., two = abs(fract((w.x - w.y * .7) / 5.6) - .5) * 2.;
  float a = smoothstep(1. - d * 1.05, 1.32 - d * 1.05, one) * step(.08, d);
  return max(a, smoothstep(1. - (d - .48) * 1.5, 1.3 - (d - .48) * 1.5, two) * step(.5, d));
}
vec3 picture(sampler2D m, vec4 at, vec2 q, float blur) { vec2 uv = (q - at.xy) / at.zw; return texture2D(m, vec2(clamp(uv.x, 0., 1.), 1. - clamp(uv.y, 0., 1.)), blur).rgb; }
/** The picture as a drawing: outlines where its colours meet, strokes for its shade. */
float drawing(sampler2D m, vec4 at) {
  vec3 dx = picture(m, at, p + vec2(2.2, 0.), 1.) - picture(m, at, p - vec2(2.2, 0.), 1.), dy = picture(m, at, p + vec2(0., 2.2), 1.) - picture(m, at, p - vec2(0., 2.2), 1.);
  float line = smoothstep(.14, .36, sqrt(dot(dx, dx) + dot(dy, dy)));
  float here = light(picture(m, at, p, 1.)), round_it = light(picture(m, at, p, 6.));
  return max(strokes(clamp(here * .55 + .26 + (here - round_it) * 1.5, 0., 1.), p) * .8, line);
}
void window(sampler2D m, vec4 b, vec4 at, vec4 h, vec2 start) {
  if (b.z <= 0.) return;
  vec2 d = abs(p - b.xy) - b.zw;
  float out_of = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
  float torn = (cloud(p / 46. + seed) - .5) * 46. + (cloud(p / 11. + 7. + seed) - .5) * 15.;
  float e = out_of + torn - h.w + (1. - h.y) * min(b.z, b.w) * 1.6;
  // While the page still closes in, its edge runs like ink.
  e += (cloud(p / 170. + 3.) - .5) * min(420., h.w * 1.6);
  // Past the map itself there is always page.
  vec2 past = max(at.xy - p, p - at.xy - at.zw);
  e = max(e, max(past.x, past.y) + 24. + torn * .5);
  if (h.x > 0.) {
    float soft = smoothstep(0., -70., out_of + (cloud(p / 60. + seed) - .5) * 110.);
    float drawn = smoothstep(-.12, .12, h.y * 1.35 - .1 - ((p.x - b.x) / b.z * .5 + .5) - (cloud(p / 70.) - .5) * .35);
    float front = length((p - start) * vec2(1., 1.15)) + (cloud(p / 75.) - .5) * 210. + (cloud(p / 15.) - .5) * 36. - h.z * 1500.;
    e = h.z > 0. ? max(out_of + torn + 4., front) : 1e4;
    inked = max(inked, drawing(m, at) * soft * drawn * h.x * (1. - smoothstep(2., -2., e)));
    wet = max(wet, exp(-abs(front) / 9.) * step(.001, h.z) * soft * (1. - step(.98, h.z)));
  }
  if (e < edge) { edge = e; land = picture(m, at, p, 0.); }
}
/** Goatskin with stains and burnt edges that still glow, or skin dyed black; for a laurel series soaked in red and gilded, or dyed purple. */
vec3 skin(vec2 q) {
  float grain = cloud(q / 2.6), patch_ = cloud(q / 120.);
  if (black > .5) return mix(mix(vec3(.030, .027, .032), vec3(.036, .012, .022), laurel), mix(vec3(.105, .086, .080), vec3(.125, .040, .070), laurel), patch_ * .8 + .25 * noise(vec2(q.x / 3. + 6. * cloud(q / 50.), q.y / 26.))) * (.75 + .5 * grain);
  vec3 c = mix(${SKIN.dark}, ${SKIN.light}, smoothstep(.2, .75, patch_)) * (.86 + .24 * grain);
  c *= 1. - .24 * smoothstep(.55, .72, cloud(q / 210. + 31.));
  vec2 near = min(p, size - p);
  float burnt = min(near.x, near.y) + (cloud(q / 52. + 11.) - .5) * 92. + (cloud(q / 9.) - .5) * 16.;
  if (laurel > .5) {
    // No fire: a torn edge soaked in red, and leaf gold that has flaked off along it.
    float cut_ = burnt * .75 + 8., soaked = 1. - smoothstep(6., 120., cut_ + (cloud(q / 34. + 3.) - .5) * 70.);
    c *= mix(vec3(1.), vec3(.60, .10, .10), soaked * .92);
    float leaf = (1. - smoothstep(16., 24., cut_ + (cloud(q / 12. + 8.) - .5) * 26.)) * smoothstep(.36, .46, cloud(q / 21. + 60.));
    float shine = .55 + .9 * smoothstep(.45, .75, cloud(p / 60. + vec2(t * .10, 0.))) + .35 * grain;
    c = mix(c, vec3(.86, .61, .22) * shine, leaf);
    return mix(c, vec3(.040, .008, .012) * (.7 + .6 * grain), 1. - smoothstep(8., 10., cut_));
  }
  c *= mix(vec3(1.), ${SKIN.burnt}, 1. - smoothstep(0., 84., burnt));
  c = mix(c, vec3(.012, .009, .008), 1. - smoothstep(8., 10., burnt));
  float glow = exp(-abs(burnt - 10.) / 3.2) * (.45 + .55 * sin(t * 2.3 + cloud(p / 30.) * 22.)) * smoothstep(.46, .62, cloud(q / 63. + vec2(t * .12, 0.)));
  return c + fire(clamp(glow, 0., 1.)) * glow * 1.5;
}
/** The lozenges pressed into the skin, worn away in patches. */
float pressed(vec2 q) {
  vec2 cell = fract(vec2(p.x + p.y, p.x - p.y) / 46.) - .5;
  float net = smoothstep(.455, .49, max(abs(cell.x), abs(cell.y))), knob = smoothstep(4.6, 3.2, length(cell * 46.));
  return max(net, knob) * smoothstep(.38, .64, cloud(q / 90. + 5.)) * (1. - min(1., inked * 2.)) * .8;
}
float there(vec2 uv) { float w = texture2D(arrival, uv).r * 8.; return smoothstep(w - .02, w + .10, t); }
float high(vec2 uv) { return texture2D(relief, uv).r; }

void main() {
  p = vec2(v.x * size.x, (1. - v.y) * size.y);
  vec2 q = p + seed;
  edge = 1e4; land = vec3(0.); inked = 0.; wet = 0.;
  window(map[0], box[0], lie[0], how[0], from[0]);
  window(map[1], box[1], lie[1], how[1], from[1]);
  float page = smoothstep(-1.5, 1.5, edge);

  // A candle stands off the page and flickers.
  float flicker = 1. + .05 * sin(t * 11.) + .045 * sin(t * 17.3 + 1.) + .05 * (noise(vec2(t * 5., 2.)) - .5);
  vec2 flame = lamp + vec2(9. * sin(t * 2.1), 7. * sin(t * 1.7));
  float candle = flicker * (1.35 * exp(-length((p - flame) * vec2(1., 1.15)) / 600.) + .20);
  float grain = cloud(q / 2.6), tool = pressed(q);
  vec3 lit = skin(q) * (black > .5 ? candle * 2.7 : candle * .95 + .44);
  if (black > .5) {
    lit += vec3(.62, .40, .13) * tool * candle * .42 * (.6 + .8 * grain);
    lit = mix(lit, vec3(.93, .66, .28) * (candle * .95 + .12) * (.7 + .5 * grain), inked * .7);
  } else {
    lit *= 1. - .32 * tool;
    lit = mix(lit, ${SKIN.ink}, inked * .86);
    lit *= min(1., 1. / max(max(lit.r, lit.g), .001));
  }

  // What is painted and gilded on the page, raised under the light.
  vec2 px = pixel / size;
  vec4 colour = texture2D(paint, v);
  float metal = texture2D(relief, v).g, on = there(v);
  float hx = high(v + vec2(px.x * 1.4, 0.)) - high(v - vec2(px.x * 1.4, 0.)), hy = high(v - vec2(0., px.y * 1.4)) - high(v + vec2(0., px.y * 1.4));
  vec2 away = normalize(p - flame) * vec2(1., -1.);
  float shade = 0.;
  for (int i = 1; i <= 5; i++) { vec2 o = v - away * px * float(i) * 2.3; shade += high(o) * there(o); }
  shade = clamp(shade / 3.2, 0., 1.) * (1. - colour.a * on);
  vec3 normal = normalize(vec3(-hx * 3.3 + (cloud(p / 8. + 20.) - .5) * .55, -hy * 3.3 + (cloud(p / 9. + 40.) - .5) * .55, 1.));
  vec3 to_light = normalize(vec3(flame - p, 300.));
  float turned = max(dot(normal, to_light), 0.), shine = pow(max(dot(normal, normalize(to_light + vec3(0., 0., 1.))), 0.), 26.);
  vec3 own = colour.rgb / max(colour.a, .001);
  own *= own;
  float lamp_on = max(candle, .52 * flicker);
  vec3 raised = own * (.30 + 1.25 * turned) * lamp_on * 1.25 + own * vec3(1.3, 1.1, .8) * shine * 2.3 * lamp_on * metal;
  raised = sqrt(max(mix(raised, own * (.35 + .9 * turned) * (lamp_on * 1.1 + .12), 1. - metal), 0.));
  float worn = smoothstep(.30, .42, cloud(p / 7. + 4.) + .35 * cloud(p / 60.));
  float k = colour.a * on * mix(1., mix(.30, 1., worn), step(.96, metal) * .75);
  vec3 body = mix(lit * (1. - .75 * shade), raised, k);

  // The land lies deeper than the page: shaded at its rim.
  vec3 deep = land * (1. - .72 * smoothstep(-60., 0., edge)) * (1. - .6 * shade);
  vec3 o = mix(mix(deep, raised, k), body, page);
  float rim = exp(-abs(edge - 1.) / 1.5) * (1. - k);
  o += max(black, laurel) > .5 ? vec3(.80, .52, .16) * rim * max(candle, .5) * smoothstep(.35, .6, cloud(p / 24.)) : fire(.42 + .3 * sin(t * 2. + cloud(p / 20.) * 20.)) * rim * .75 * smoothstep(.42, .6, cloud(p / 40. + t * .1));
  o += (black > .5 ? vec3(1., .72, .3) : vec3(.9, .5, .16)) * wet * .55;

  // Sparks rise from below; gold dust hangs in the light.
  for (int i = 0; i < 13; i++) {
    float f = float(i), rise = mod(t * (50. + 80. * hash(vec2(f, 1.))) * (1. - .8 * laurel) + size.y * 1.25 * hash(vec2(f, 2.)), size.y * 1.25);
    float far = length(p - vec2(size.x * hash(vec2(f, 3.)) + 36. * sin(t * 1.3 + f) + rise * .18, size.y + 40. - rise));
    o += mix(vec3(1., .48, .12), vec3(.95, .72, .32), laurel) * (exp(-pow(far / (1. + 1.4 * hash(vec2(f, 4.))), 2.)) + .16 * exp(-far / 9.)) * (.55 + .45 * sin(t * 9. + f * 3.));
  }
  o *= 1. - (black > .5 ? .5 : .30) * smoothstep(.35, 1.05, length((v - .5) * vec2(1., .82)) * 1.35);
  gl_FragColor = vec4(o, 1.);
}`;

/**
 * The ways from picture `a` to picture `b`, k from 0 to 1. `kind` 0: fire eats `a` from `heart` on. 1: `a` is turned like a leaf and
 * shows its back. 2: ink runs over `a`, and `b` stands in it. 3: a blade cuts `a` open.
 */
export const PASSAGE = /* glsl */ `${NOISE}
uniform sampler2D a, b;
uniform vec2 size, heart;
uniform float k, t, kind, black;
vec2 p;
vec3 at(sampler2D m, vec2 q) { return texture2D(m, vec2(q.x / size.x, 1. - q.y / size.y)).rgb; }
vec3 burnt() {
  float hole = length((p - heart) * vec2(1., 1.12)) + (cloud(p / 75. + vec2(0., t * .25)) - .5) * 250. + (cloud(p / 17.) - .5) * 52. - (k * 1500. - 140.);
  vec3 o = mix(at(b, p), at(a, p), smoothstep(-2., 2., hole));
  float before = step(0., hole);
  o *= 1. - .93 * smoothstep(95., 0., hole) * before;
  float flame = exp(-abs(hole - 3.) / 7.) * (.75 + .5 * cloud(p / 14. + vec2(0., t * 3.)));
  float ember = smoothstep(60., 0., hole) * before * smoothstep(.5, .75, cloud(p / 13. + vec2(0., t * 2.2)));
  o += fire(clamp(flame, 0., 1.)) * flame * 1.6 + fire(.5) * ember * .7;
  return o + vec3(.55, .2, .04) * exp(-max(-hole, 0.) / 90.) * (1. - before) * .5 * (1. - smoothstep(.75, 1., k));
}
vec3 turned() {
  // A roll of radius R runs from the right edge to the left; behind it lies the back of the leaf.
  const float R = 95.;
  float roll = mix(size.x + 60., -R * 3.4, k), d = p.x + (p.y - size.y * .5) * .16 * sin(3.14159 * k) - roll, edge = size.x + 30.;
  float grain = cloud(p / 3.), patch_ = cloud(p / 110. + 4.);
  vec3 back = black > .5 ? mix(vec3(.10, .085, .085), vec3(.21, .18, .165), patch_) * (.7 + .6 * grain) : mix(vec3(.46, .33, .18), vec3(.86, .72, .48), patch_) * (.8 + .35 * grain);
  if (d > R) return at(b, p) * (1. - .62 * exp(-(d - R) / 70.) * (1. - k * .5));
  if (d > 0.) {
    float turn = asin(d / R), far = (3.14159 - turn) * R, near = turn * R;
    if (roll + far < edge) return back * (.35 + .9 * cos(turn));
    if (roll + near < size.x) return at(a, vec2(p.x - d + near, p.y)) * (.55 + .45 * cos(turn));
    return at(b, p) * (1. - .62 * exp(-d / 70.));
  }
  float s = 3.14159 * R - d;
  if (roll + s < edge) return back * (.95 + .30 * exp(d / 60.));
  return at(a, p) * (1. - .5 * exp(-(roll + s - edge) / 60.) * step(.001, k));
}
vec3 inked() {
  float n = cloud(p / 150. + 2.) * .62 + cloud(p / 34.) * .28 + .10 * noise(p / 7.);
  float first = clamp(k * 2., 0., 1.), then = clamp(k * 2. - 1., 0., 1.), in_ = first * 1.05 - n - .02, out_ = then * 1.05 - (1. - n) * .95 - .02;
  vec3 o = mix(at(a, p) * (1. - .45 * smoothstep(-.09, 0., in_) * step(.001, k)), vec3(.022, .014, .012) * (.6 + .8 * cloud(p / 60.)), smoothstep(0., .035, in_));
  o += black * vec3(.9, .6, .2) * exp(-abs(in_) / .012) * (1. - step(.999, first)) * .7;
  o = mix(o, at(b, p), smoothstep(0., .05, out_) * step(.0001, then));
  o = mix(o, at(b, p), step(.9999, k));
  return o + black * vec3(.9, .6, .2) * exp(-abs(out_) / .012) * step(.0001, then) * (1. - step(.999, then)) * .7;
}
vec3 cut() {
  vec2 along = normalize(vec2(1., -.42)), across = vec2(-along.y, along.x), q = p - size * .5;
  float jag = (cloud(p / 40.) - .5) * 16. + (cloud(p / 7.) - .5) * 5., s = dot(q, across) + jag;
  float far = dot(q, along) / (size.x * .62) * .5 + .5, slash = clamp(k / .22, 0., 1.), go = clamp((k - .22) / .78, 0., 1.);
  go *= go;
  float open = go * size.x * .62;
  vec3 o = at(a, p);
  if (k >= .22) {
    if (abs(s) < open) o = at(b, p) * (1. - .6 * exp(-(open - abs(s)) / 45.) * (1. - go));
    else o = at(a, p - across * sign(s) * open) + (black > .5 ? vec3(.8, .5, .18) : vec3(.25, .1, .02)) * exp(-(abs(s) - open) / 3.);
  }
  float flash = smoothstep(.02, 0., far - slash * 1.05) * (1. - smoothstep(.1, .5, go)) * (1. - go) * step(.001, k);
  return o + vec3(1., .93, .78) * exp(-abs(s - jag) / 2.2) * flash * 1.6 + vec3(.9, .5, .2) * exp(-abs(s - jag) / 22.) * flash * .5;
}
void main() {
  p = vec2(v.x * size.x, (1. - v.y) * size.y);
  gl_FragColor = vec4(kind < .5 ? burnt() : kind < 1.5 ? turned() : kind < 2.5 ? inked() : cut(), 1.);
}`;
