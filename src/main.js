import { createScene } from './scene.js'
import { createStarfield, tickStarfield } from './starfield.js'
import { buildBodies } from './bodies.js'
import { setupControls } from './controls.js'

// --- Shared UI state -------------------------------------------------------
// Every slider/toggle mutates this object; the render loop reads from it.
const state = {
  timeSpeed: 20, // simulated days per real second
  paused: false,
  sizeScale: 5, // ×true-scale-vs-Sun; proportions stay exact, just magnified
  distanceScale: 12,
  sunBrightness: 0.8,
  showOrbits: true,
  showLabels: true,
  showStars: true,
  trueDistances: false, // false = √a compression; true = exact proportional
  focus: 'Sun',
}

const container = document.getElementById('app')
const sceneCtx = createScene(container)
const { scene, camera, controls, render } = sceneCtx

// Starfield background.
const starfield = createStarfield()
scene.add(starfield)
sceneCtx.starfield = starfield

// Build the Sun, planets, orbits, labels.
const bodies = buildBodies(scene, state)
bodies.update(0)

// --- Camera focus / follow -------------------------------------------------
// When the user picks a body, the camera smoothly retargets onto it and then
// follows it as it moves along its orbit (preserving the viewing offset).
let following = 'Sun'

function focusOn(name) {
  following = name
}

// Frame the whole system from a 3/4 overview, sized to the current distance
// model (so it works in both compressed and true-scale modes).
function fitView() {
  following = 'Sun'
  state.focus = 'Sun'
  const R = bodies.getSystemRadius()
  camera.position.set(0, R * 0.55, R * 1.15)
  controls.target.set(0, 0, 0)
}

function updateFollow() {
  const target = bodies.getFocusTarget(following)
  // Translate the camera by the same delta we move the target, so the body
  // stays framed while we ease toward it.
  const delta = target.clone().sub(controls.target).multiplyScalar(0.08)
  controls.target.add(delta)
  camera.position.add(delta)
}

// --- Controls panel --------------------------------------------------------
setupControls({
  state,
  bodies,
  scene: sceneCtx,
  onFocus: focusOn,
  onResetView: fitView,
  onFitView: fitView,
})

// Start framed to the system.
fitView()

// Apply initial appearance state.
sceneCtx.bloom.strength = state.sunBrightness
bodies.setOrbitsVisible(state.showOrbits)
bodies.setLabelsVisible(state.showLabels)

// --- Animation loop --------------------------------------------------------
let simDays = 0
let last = performance.now()

function animate(now) {
  const dt = Math.min((now - last) / 1000, 0.1) // clamp after tab-switch
  last = now

  if (!state.paused) simDays += dt * state.timeSpeed

  bodies.update(simDays)
  tickStarfield(starfield, dt)
  updateFollow()
  controls.update()
  render()

  requestAnimationFrame(animate)
}

// Hide the loading splash once the first frame is ready.
requestAnimationFrame((t) => {
  last = t
  animate(t)
  const loading = document.getElementById('loading')
  if (loading) loading.classList.add('hidden')
})
