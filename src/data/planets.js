// Real(ish) orbital + physical data for the Sun and eight planets.
//
// Orbital elements are approximate J2000 mean values:
//   a       semi-major axis (AU)
//   e       eccentricity (dimensionless)
//   period  orbital period (Earth days)
//   i       inclination to the ecliptic (degrees)
//   om      longitude of ascending node, Ω (degrees)
//   w       argument of periapsis, ω (degrees)
//   radius  mean physical radius (km) — used only for relative display sizing
//   spin    sidereal rotation period (hours) — used for cosmetic axial spin
//
// Angles are stored in degrees here for readability and converted to radians
// where the math needs them (see kepler.js / bodies.js).

const DEG = Math.PI / 180

/** Convert the human-friendly degree fields into radians for the math layer. */
function toRadians(p) {
  return {
    ...p,
    i: p.i * DEG,
    om: p.om * DEG,
    w: p.w * DEG,
  }
}

export const SUN = {
  name: 'Sun',
  radius: 696000,
  color: 0xffcc33,
}

export const PLANETS = [
  {
    name: 'Mercury',
    color: 0x9c8a7a,
    radius: 2440,
    spin: 1407.6,
    a: 0.3871, e: 0.2056, period: 87.97, i: 7.0, om: 48.33, w: 29.12,
  },
  {
    name: 'Venus',
    color: 0xd9b38c,
    radius: 6052,
    spin: -5832.5,
    a: 0.7233, e: 0.0068, period: 224.7, i: 3.39, om: 76.68, w: 54.88,
  },
  {
    name: 'Earth',
    color: 0x4a7fd6,
    radius: 6371,
    spin: 23.93,
    a: 1.0, e: 0.0167, period: 365.25, i: 0.0, om: -11.26, w: 114.21,
  },
  {
    name: 'Mars',
    color: 0xc1440e,
    radius: 3390,
    spin: 24.62,
    a: 1.5237, e: 0.0934, period: 686.98, i: 1.85, om: 49.56, w: 286.5,
  },
  {
    name: 'Jupiter',
    color: 0xd8b88a,
    radius: 69911,
    spin: 9.93,
    a: 5.2026, e: 0.0484, period: 4332.59, i: 1.3, om: 100.49, w: 273.87,
  },
  {
    name: 'Saturn',
    color: 0xe3d9a8,
    radius: 58232,
    spin: 10.66,
    ring: { inner: 1.3, outer: 2.3, color: 0xcabd92, tilt: 26.7 },
    a: 9.5549, e: 0.0539, period: 10759.22, i: 2.49, om: 113.64, w: 339.39,
  },
  {
    name: 'Uranus',
    color: 0x9fd9e3,
    radius: 25362,
    spin: -17.24,
    a: 19.2184, e: 0.0473, period: 30688.5, i: 0.77, om: 74.01, w: 96.54,
  },
  {
    name: 'Neptune',
    color: 0x3b66c9,
    radius: 24622,
    spin: 16.11,
    a: 30.1104, e: 0.0086, period: 60182.0, i: 1.77, om: 131.78, w: 273.19,
  },
].map(toRadians)
