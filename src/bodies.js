import {
  Mesh,
  SphereGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
  RingGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  LineLoop,
  LineBasicMaterial,
  CanvasTexture,
  DoubleSide,
  Group,
  Color,
  Vector3,
} from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { positionAtTime } from './kepler.js'
import { SUN, PLANETS } from './data/planets.js'

// ---------------------------------------------------------------------------
// Display scaling
//
// Real distances/sizes span orders of magnitude, so we compress them for a
// readable scene while preserving each orbit's own shape:
//   - Each orbit is scaled UNIFORMLY by a per-planet factor, so its ellipse
//     stays a true Kepler ellipse; only the SPACING between orbits is
//     compressed (via sqrt of semi-major axis).
//   - Planet radii are kept to TRUE scale relative to the Sun (see
//     planetDisplayRadius); a single uniform slider magnifies them all
//     together for visibility without distorting their proportions.
// ---------------------------------------------------------------------------

const SUN_RADIUS_KM = 696000 // the Sun is the unit of size for every body
const SUN_DISPLAY_RADIUS = 2.8 // Sun's on-screen radius (scene units)
const ORBIT_SEGMENTS = 256

// Scene radius of an orbit's semi-major axis.
//   trueScale = true  → exact proportional distances (a · scale): scientifically
//                       correct spacing, but inner planets cluster near the Sun.
//   trueScale = false → √a compression so all orbits read clearly on one screen.
// Either way each orbit is scaled UNIFORMLY, so its ellipse shape, eccentricity
// and inclination stay exact — only the inter-orbit spacing differs.
function orbitDisplayRadius(aAU, distanceScale, trueScale) {
  return (trueScale ? aAU : Math.sqrt(aAU)) * distanceScale
}

/** Per-planet uniform scale that maps AU positions into scene units. */
function orbitScaleFactor(aAU, distanceScale, trueScale) {
  return orbitDisplayRadius(aAU, distanceScale, trueScale) / aAU
}

/** Scene radius of a planet sphere given the size slider. */
// True size relative to the Sun. At sizeScale = 1 every body — Sun and
// planets alike — is to exact scale (e.g. Jupiter is ~10% of the Sun's radius,
// Earth ~0.9%). sizeScale is a single UNIFORM magnification applied to all
// planets, so raising it for visibility never distorts the proportions
// between bodies.
function planetDisplayRadius(radiusKm, sizeScale) {
  return SUN_DISPLAY_RADIUS * (radiusKm / SUN_RADIUS_KM) * sizeScale
}

/**
 * Build a small procedural surface texture so planets aren't flat discs:
 * a tinted base with soft mottling. Cheap and dependency-free.
 */
function makeSurfaceTexture(hexColor) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  const base = new Color(hexColor)
  ctx.fillStyle = `#${base.getHexString()}`
  ctx.fillRect(0, 0, size, size)

  // Mottled blobs, lighter and darker than the base.
  for (let i = 0; i < 900; i++) {
    const x = pseudo(i * 2 + 1) * size
    const y = pseudo(i * 2 + 2) * size
    const r = 2 + pseudo(i * 3 + 5) * 14
    const shade = (pseudo(i * 5 + 7) - 0.5) * 0.5
    const c = base.clone().offsetHSL(0, 0, shade)
    ctx.fillStyle = `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},0.25)`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new CanvasTexture(canvas)
  return tex
}

function pseudo(n) {
  const x = Math.sin(n * 91.37 + 17.13) * 28461.21
  return x - Math.floor(x)
}

/** Build the orbit-path line geometry (in scene units) for an orbit. */
function buildOrbitLine(el, distanceScale, hexColor, trueScale) {
  const positions = new Float32Array((ORBIT_SEGMENTS + 1) * 3)
  const factor = orbitScaleFactor(el.a, distanceScale, trueScale)
  const tmp = new Vector3()

  for (let s = 0; s <= ORBIT_SEGMENTS; s++) {
    // Sample the full orbit by sweeping time across one period.
    const days = (s / ORBIT_SEGMENTS) * el.period
    positionAtTime(el, days, tmp).multiplyScalar(factor)
    positions[s * 3] = tmp.x
    positions[s * 3 + 1] = tmp.y
    positions[s * 3 + 2] = tmp.z
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  const material = new LineBasicMaterial({
    color: hexColor,
    transparent: true,
    opacity: 0.35,
  })
  return new LineLoop(geometry, material)
}

/**
 * Build the Sun, all planets, their orbit lines and labels, and add them to
 * the scene. Returns an object the animation loop / controls drive.
 *
 * @param {import('three').Scene} scene
 * @param {object} state shared UI state (sizeScale, distanceScale, …)
 */
export function buildBodies(scene, state) {
  // --- Sun ---------------------------------------------------------------
  const sunMat = new MeshBasicMaterial({ color: SUN.color }) // unlit
  sunMat.color.multiplyScalar(2.5) // push into HDR so ONLY the Sun blooms
  const sunMesh = new Mesh(new SphereGeometry(SUN_DISPLAY_RADIUS, 48, 48), sunMat)
  sunMesh.name = 'Sun'
  scene.add(sunMesh)

  const sunGroup = new Group()
  sunGroup.add(makeLabel('Sun'))
  sunMesh.add(sunGroup)

  // --- Planets -----------------------------------------------------------
  const planets = PLANETS.map((el) => {
    const radius = planetDisplayRadius(el.radius, state.sizeScale)
    const texture = makeSurfaceTexture(el.color)
    const mesh = new Mesh(
      new SphereGeometry(1, 40, 40), // unit sphere; scaled below
      new MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0.0 }),
    )
    mesh.scale.setScalar(radius)
    mesh.name = el.name

    const pivot = new Group() // holds mesh; we set position on the pivot
    pivot.add(mesh)
    scene.add(pivot)

    // Optional ring (Saturn).
    if (el.ring) {
      mesh.add(buildRing(el.ring))
    }

    // Label, attached to the pivot so it tracks the planet.
    const label = makeLabel(el.name)
    pivot.add(label)

    const orbitLine = buildOrbitLine(
      el,
      state.distanceScale,
      el.color,
      state.trueDistances,
    )
    scene.add(orbitLine)

    return {
      el,
      mesh,
      pivot,
      label,
      orbitLine,
      // mutable copy of elements so the playground sliders can deform orbits
      live: { a: el.a, e: el.e, period: el.period, i: el.i, om: el.om, w: el.w },
    }
  })

  const _pos = new Vector3()

  /** Place every body for the given simulation time (in days). */
  function update(simDays) {
    for (const p of planets) {
      const factor = orbitScaleFactor(
        p.live.a,
        state.distanceScale,
        state.trueDistances,
      )
      positionAtTime(p.live, simDays, _pos).multiplyScalar(factor)
      p.pivot.position.copy(_pos)
      // Cosmetic axial spin.
      if (p.el.spin) {
        p.mesh.rotation.y = (simDays * 24 / p.el.spin) * 0.2
      }
    }
  }

  /** Recompute sizes / orbit geometry after a scale or element change. */
  function relayout() {
    for (const p of planets) {
      p.mesh.scale.setScalar(planetDisplayRadius(p.el.radius, state.sizeScale))
      // Rebuild the orbit line in place.
      const newLine = buildOrbitLine(
        p.live,
        state.distanceScale,
        p.el.color,
        state.trueDistances,
      )
      p.orbitLine.geometry.dispose()
      p.orbitLine.geometry = newLine.geometry
    }
  }

  // Outermost orbit radius in scene units — used to frame the camera when the
  // distance model changes.
  function getSystemRadius() {
    const maxA = Math.max(...PLANETS.map((p) => p.a))
    return orbitDisplayRadius(maxA, state.distanceScale, state.trueDistances)
  }

  /** Toggle orbit-path visibility. */
  function setOrbitsVisible(v) {
    for (const p of planets) p.orbitLine.visible = v
  }

  /** Toggle label visibility (sun + planets). */
  function setLabelsVisible(v) {
    for (const child of [sunGroup, ...planets.map((p) => p.label)]) {
      child.visible = v
    }
  }

  /** World position of a body by name (for camera focus). */
  function getFocusTarget(name) {
    if (name === 'Sun') return sunMesh.position.clone()
    const p = planets.find((x) => x.el.name === name)
    return p ? p.pivot.position.clone() : new Vector3()
  }

  return {
    sunMesh,
    planets,
    update,
    relayout,
    getSystemRadius,
    setOrbitsVisible,
    setLabelsVisible,
    getFocusTarget,
    names: ['Sun', ...PLANETS.map((p) => p.name)],
  }
}

// --- helpers ---------------------------------------------------------------

function makeLabel(text) {
  const div = document.createElement('div')
  div.className = 'planet-label'
  div.textContent = text
  const obj = new CSS2DObject(div)
  obj.position.set(0, 0, 0)
  return obj
}

function buildRing({ inner, outer, color, tilt }) {
  const geometry = new RingGeometry(inner, outer, 96)
  // RingGeometry lies in the XY plane; rotate it flat then apply axial tilt.
  geometry.rotateX(-Math.PI / 2)
  const material = new MeshBasicMaterial({
    map: makeRingTexture(color),
    side: DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })
  const ring = new Mesh(geometry, material)
  ring.rotation.z = (tilt * Math.PI) / 180
  return ring
}

function makeRingTexture(hexColor) {
  // A radial alpha gradient gives the ring soft inner/outer edges and a gap.
  const w = 256
  const h = 8
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const c = new Color(hexColor)
  const rgb = `${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0}`
  for (let x = 0; x < w; x++) {
    const t = x / w
    // Two soft bands with a faint gap (Cassini-ish).
    let a = 0.9
    if (t < 0.08 || t > 0.97) a = 0.0
    else if (t > 0.55 && t < 0.62) a = 0.25
    ctx.fillStyle = `rgba(${rgb},${a})`
    ctx.fillRect(x, 0, 1, h)
  }
  const tex = new CanvasTexture(canvas)
  return tex
}
