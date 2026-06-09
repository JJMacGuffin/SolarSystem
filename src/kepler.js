import { Vector3 } from 'three'

// Keplerian orbital mechanics.
//
// Given an orbit's classical elements and an elapsed time, we compute the
// body's position. Because the orbit is solved analytically from the elements
// every frame (rather than integrated), it is perfectly stable forever — no
// numerical drift. This is what gives the "always looks correct" behaviour.

/**
 * Solve Kepler's equation  M = E - e·sin(E)  for the eccentric anomaly E,
 * using Newton–Raphson. Converges in a handful of iterations for e < 1.
 *
 * @param {number} M mean anomaly (radians)
 * @param {number} e eccentricity
 * @returns {number} eccentric anomaly E (radians)
 */
export function solveKepler(M, e) {
  // Normalise M into [0, 2π) for numerical stability.
  M = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  let E = e < 0.8 ? M : Math.PI
  for (let iter = 0; iter < 10; iter++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= dE
    if (Math.abs(dE) < 1e-7) break
  }
  return E
}

/**
 * Position of a body in heliocentric scene coordinates (AU), at a given time.
 *
 * The result is expressed in three.js axes (Y is "up"): the ecliptic plane
 * maps onto the X–Z plane, with orbital inclination tilting bodies in Y.
 *
 * @param {object} el orbital elements with { a, e, period, i, om, w } —
 *                     angles (i, om, w) already in radians.
 * @param {number} days elapsed simulation time in Earth days.
 * @param {Vector3} [target] optional Vector3 to write into (avoids allocation).
 * @returns {Vector3} position in AU.
 */
export function positionAtTime(el, days, target = new Vector3()) {
  const { a, e, period, i, om, w } = el

  const M = 2 * Math.PI * (days / period)
  const E = solveKepler(M, e)

  // Coordinates in the orbital (perifocal) plane: +x toward periapsis.
  const px = a * (Math.cos(E) - e)
  const py = a * Math.sqrt(1 - e * e) * Math.sin(E)

  const cosO = Math.cos(om)
  const sinO = Math.sin(om)
  const cosw = Math.cos(w)
  const sinw = Math.sin(w)
  const cosi = Math.cos(i)
  const sini = Math.sin(i)

  // Perifocal → ecliptic rotation (standard 3-1-3 Euler sequence: Ω, i, ω).
  const xEcl =
    (cosO * cosw - sinO * sinw * cosi) * px +
    (-cosO * sinw - sinO * cosw * cosi) * py
  const yEcl =
    (sinO * cosw + cosO * sinw * cosi) * px +
    (-sinO * sinw + cosO * cosw * cosi) * py
  const zEcl = sinw * sini * px + cosw * sini * py

  // Map ecliptic (x, y in-plane / z up) onto three.js (y up).
  return target.set(xEcl, zEcl, yEcl)
}
