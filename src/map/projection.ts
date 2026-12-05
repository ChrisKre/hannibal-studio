/**
 * Transverse Mercator on the WGS 84 ellipsoid (the datum of GLO-30), by Krüger's series to the fourth order in n
 * (Karney 2011, "Transverse Mercator with an accuracy of a few nanometers"). Within a few hundred kilometres of the
 * central meridian the series is far finer than a pixel. Coordinates are metres east and north of the origin
 * (lon0, lat0), with scale k0 on the central meridian.
 *
 * Shared by the build (Node) and the page (browser): plain Math, no imports.
 */
export interface Projection {
  lon0: number;
  lat0: number;
  k0: number;
}

const A_AXIS = 6378137;
const F = 1 / 298.257223563;
const N = F / (2 - F);
const E = Math.sqrt(F * (2 - F));
const n2 = N * N;
const n3 = n2 * N;
const n4 = n3 * N;
/** Radius of the rectifying sphere. */
const A = (A_AXIS / (1 + N)) * (1 + n2 / 4 + n4 / 64);
const ALPHA = [N / 2 - (2 * n2) / 3 + (5 * n3) / 16 + (41 * n4) / 180, (13 * n2) / 48 - (3 * n3) / 5 + (557 * n4) / 1440, (61 * n3) / 240 - (103 * n4) / 140, (49561 * n4) / 161280];
const BETA = [N / 2 - (2 * n2) / 3 + (37 * n3) / 96 - n4 / 360, n2 / 48 + n3 / 15 - (437 * n4) / 1440, (17 * n3) / 480 - (37 * n4) / 840, (4397 * n4) / 161280];
const DELTA = [2 * N - (2 * n2) / 3 - 2 * n3 + (116 * n4) / 45, (7 * n2) / 3 - (8 * n3) / 5 - (227 * n4) / 45, (56 * n3) / 15 - (136 * n4) / 35, (4279 * n4) / 630];
const RAD = Math.PI / 180;

/** ξ and η on the rectifying sphere, before scaling. */
function gauss(lon: number, lat: number, lon0: number): [number, number] {
  const phi = lat * RAD;
  const lam = (lon - lon0) * RAD;
  const s = Math.sin(phi);
  const t = Math.sinh(Math.atanh(s) - E * Math.atanh(E * s));
  const xi1 = Math.atan2(t, Math.cos(lam));
  const eta1 = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let xi = xi1;
  let eta = eta1;
  for (let j = 1; j <= 4; j++) {
    xi += ALPHA[j - 1]! * Math.sin(2 * j * xi1) * Math.cosh(2 * j * eta1);
    eta += ALPHA[j - 1]! * Math.cos(2 * j * xi1) * Math.sinh(2 * j * eta1);
  }
  return [xi, eta];
}

/** Metres east and north of the origin. */
export function forward(p: Projection, lon: number, lat: number): [number, number] {
  const [xi, eta] = gauss(lon, lat, p.lon0);
  const [xi0] = gauss(p.lon0, p.lat0, p.lon0);
  return [p.k0 * A * eta, p.k0 * A * (xi - xi0)];
}

/** Longitude and latitude in degrees. */
export function inverse(p: Projection, x: number, y: number): [number, number] {
  const [xi0] = gauss(p.lon0, p.lat0, p.lon0);
  const xi = y / (p.k0 * A) + xi0;
  const eta = x / (p.k0 * A);
  let xi1 = xi;
  let eta1 = eta;
  for (let j = 1; j <= 4; j++) {
    xi1 -= BETA[j - 1]! * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    eta1 -= BETA[j - 1]! * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  const chi = Math.asin(Math.sin(xi1) / Math.cosh(eta1));
  let phi = chi;
  for (let j = 1; j <= 4; j++) phi += DELTA[j - 1]! * Math.sin(2 * j * chi);
  return [p.lon0 + Math.atan2(Math.sinh(eta1), Math.cos(xi1)) / RAD, phi / RAD];
}

/** The ellipsoid, for tests that integrate the meridian independently of the series. */
export const WGS84 = { a: A_AXIS, f: F };
