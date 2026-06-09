import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  AmbientLight,
  PointLight,
  Vector2,
  ACESFilmicToneMapping,
  SRGBColorSpace,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

/**
 * Create the renderer, camera, lighting, post-processing and label overlay.
 * Returns the pieces the rest of the app wires planets and controls into.
 *
 * @param {HTMLElement} container element to mount the canvas into.
 */
export function createScene(container) {
  const scene = new Scene()

  const camera = new PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    5000,
  )
  camera.position.set(0, 60, 140)

  // --- WebGL renderer -----------------------------------------------------
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.outputColorSpace = SRGBColorSpace
  container.appendChild(renderer.domElement)

  // --- Label overlay (CSS2D) ---------------------------------------------
  const labelRenderer = new CSS2DRenderer()
  labelRenderer.setSize(window.innerWidth, window.innerHeight)
  labelRenderer.domElement.style.position = 'fixed'
  labelRenderer.domElement.style.top = '0'
  labelRenderer.domElement.style.left = '0'
  labelRenderer.domElement.style.pointerEvents = 'none'
  container.appendChild(labelRenderer.domElement)

  // --- Camera controls ----------------------------------------------------
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.minDistance = 3
  controls.maxDistance = 2000

  // --- Lighting -----------------------------------------------------------
  // The Sun is a point light at the origin; a faint ambient keeps night sides
  // from being pure black.
  const sunLight = new PointLight(0xffffff, 1.3, 0, 0.0)
  scene.add(sunLight)
  const ambient = new AmbientLight(0x223044, 0.35)
  scene.add(ambient)

  // --- Post-processing: bloom for the sun glow ---------------------------
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(
    new Vector2(window.innerWidth, window.innerHeight),
    0.8, // strength
    0.5, // radius — tight halo, doesn't spill over nearby planets
    1.0, // threshold — only the HDR Sun (see bodies.js) clears this; lit
    //                   planet surfaces stay below it, so they never bloom
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  // --- Resize handling ----------------------------------------------------
  function onResize() {
    const w = window.innerWidth
    const h = window.innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    composer.setSize(w, h)
    labelRenderer.setSize(w, h)
  }
  window.addEventListener('resize', onResize)

  function render() {
    composer.render()
    labelRenderer.render(scene, camera)
  }

  return { scene, camera, renderer, controls, composer, bloom, sunLight, labelRenderer, render }
}
