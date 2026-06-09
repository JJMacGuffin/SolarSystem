import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
  AdditiveBlending,
  Group,
} from 'three'

// ---------------------------------------------------------------------------
// Milky Way starfield
//
// Reality: we sit inside the galactic disk, so the overwhelming majority of
// stars are concentrated in a bright band — the Milky Way — with density
// falling off sharply away from the galactic plane. A sparse scattering of
// nearby stars fills the rest of the sky.
//
// We model that with three additive point layers, built in a "galactic" frame
// where the disk lies in the X–Z plane and +Y is the galactic pole:
//   1. haze  — dense, dim, fat points hugging the plane → the diffuse glow band
//   2. band  — the bulk of the stars, Gaussian-distributed about the plane
//   3. halo  — a thin uniform all-sky scatter
//
// The whole thing is tilted ~60° (the real galactic/ecliptic angle) and slowly
// rotates about the galactic pole for a living sky.
// ---------------------------------------------------------------------------

const SHELL_RADIUS = 900
const GALACTIC_TILT = 1.05 // ~60.2° between the galactic plane and the ecliptic
const GALACTIC_ROLL = 0.4 // extra roll so the band isn't axis-aligned
const SPIN_RATE = 0.01 // radians/second about the galactic pole

export function createStarfield() {
  const galaxy = new Group()
  galaxy.name = 'starfield'

  // Spinner holds everything in the galactic frame; rotating its local Y
  // (the galactic pole) sweeps the sky about the pole.
  const spinner = new Group()
  galaxy.add(spinner)

  spinner.add(buildHaze(3200, 7))
  spinner.add(buildBand(9000, 11))
  spinner.add(buildHalo(1600))

  // Orient the galactic plane relative to the ecliptic.
  galaxy.rotation.set(GALACTIC_TILT, 0, GALACTIC_ROLL)

  galaxy.userData.spinner = spinner
  galaxy.userData.spinRate = SPIN_RATE
  return galaxy
}

/** Advance the slow rotation about the galactic pole. */
export function tickStarfield(galaxy, dt) {
  if (galaxy?.userData?.spinner) {
    galaxy.userData.spinner.rotation.y += galaxy.userData.spinRate * dt
  }
}

// --- layers ----------------------------------------------------------------

// Diffuse glow band: fat, very faint, additive points tight to the plane.
function buildHaze(count, sigmaDeg) {
  const { positions, colors } = bandPoints(count, sigmaDeg, 0x11, (seed) => {
    const b = 0.1 + 0.08 * pseudo(seed * 5 + 3)
    return [b, b, b * 1.15] // faintly blue-white
  })
  return makePoints(positions, colors, {
    size: 7,
    opacity: 0.65,
    blending: AdditiveBlending,
  })
}

// The main population of stars, Gaussian about the galactic plane.
function buildBand(count, sigmaDeg) {
  const { positions, colors } = bandPoints(count, sigmaDeg, 0x22, starColor)
  return makePoints(positions, colors, { size: 1.5, opacity: 0.95 })
}

// Sparse, uniform all-sky stars (the nearby field).
function buildHalo(count) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  for (let s = 0; s < count; s++) {
    const u = pseudo(s * 3 + 101)
    const v = pseudo(s * 3 + 202)
    const theta = 2 * Math.PI * u
    const phi = Math.acos(2 * v - 1)
    const r = SHELL_RADIUS * (0.9 + 0.1 * pseudo(s * 7 + 13))
    const i = s * 3
    positions[i] = r * Math.sin(phi) * Math.cos(theta)
    positions[i + 1] = r * Math.cos(phi)
    positions[i + 2] = r * Math.sin(phi) * Math.sin(theta)
    const [cr, cg, cb] = starColor(s * 13 + 7)
    colors[i] = cr * 0.7
    colors[i + 1] = cg * 0.7
    colors[i + 2] = cb * 0.7
  }
  return makePoints(positions, colors, { size: 1.3, opacity: 0.85 })
}

// --- helpers ---------------------------------------------------------------

// Distribute `count` points about the galactic plane (X–Z), with elevation
// off the plane drawn from a Gaussian of width `sigmaDeg`.
function bandPoints(count, sigmaDeg, seedBase, colorFn) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sigma = (sigmaDeg * Math.PI) / 180
  for (let s = 0; s < count; s++) {
    const az = 2 * Math.PI * pseudo(s * 2 + seedBase + 1)
    // Gaussian elevation via Box–Muller, clamped to a hemisphere.
    const u1 = Math.max(1e-4, pseudo(s * 2 + seedBase + 2))
    const u2 = pseudo(s * 3 + seedBase + 9)
    const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
    const elev = Math.max(-1.4, Math.min(1.4, g * sigma))
    const r = SHELL_RADIUS * (0.9 + 0.1 * pseudo(s * 5 + seedBase + 4))
    const ce = Math.cos(elev)
    const i = s * 3
    positions[i] = r * ce * Math.cos(az)
    positions[i + 1] = r * Math.sin(elev)
    positions[i + 2] = r * ce * Math.sin(az)
    const [cr, cg, cb] = colorFn(s + seedBase)
    colors[i] = cr
    colors[i + 1] = cg
    colors[i + 2] = cb
  }
  return { positions, colors }
}

// Per-star colour: mostly white, a few blue (hot) and warm (cool) stars,
// with varied brightness.
function starColor(seed) {
  const b = 0.55 + 0.45 * pseudo(seed * 7 + 1)
  const t = pseudo(seed * 11 + 5)
  if (t < 0.12) return [b * 0.85, b * 0.9, b] // blue-white
  if (t > 0.9) return [b, b * 0.82, b * 0.62] // warm
  return [b, b, b] // white
}

function makePoints(positions, colors, { size, opacity, blending }) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const params = {
    size,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
  }
  if (blending !== undefined) params.blending = blending
  return new Points(geometry, new PointsMaterial(params))
}

// Deterministic pseudo-random in [0,1) — keeps the sky identical across reloads.
function pseudo(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
