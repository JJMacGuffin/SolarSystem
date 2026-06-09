import GUI from 'lil-gui'

/**
 * Build the lil-gui control panel and wire every slider/toggle to the shared
 * `state` object and the relevant scene callbacks.
 *
 * @param {object} ctx
 * @param {object} ctx.state         shared mutable UI state
 * @param {object} ctx.bodies        result of buildBodies()
 * @param {object} ctx.scene         pieces from createScene() (bloom, sunLight, starfield)
 * @param {(name:string)=>void} ctx.onFocus  callback when camera focus changes
 * @param {()=>void} ctx.onResetView          callback for "Reset View"
 */
export function setupControls({
  state,
  bodies,
  scene,
  onFocus,
  onResetView,
  onFitView,
}) {
  const gui = new GUI({ title: 'Controls' })

  // --- Time --------------------------------------------------------------
  const time = gui.addFolder('Time')
  time.add(state, 'timeSpeed', 0, 200, 1).name('Speed (days/sec)')
  time.add(state, 'paused').name('Pause')
  time.open()

  // --- Scale -------------------------------------------------------------
  const scale = gui.addFolder('Scale')
  scale
    .add(state, 'sizeScale', 1, 20, 0.5)
    .name('Planet size (×true)')
    .onChange(() => bodies.relayout())
  scale
    .add(state, 'distanceScale', 4, 40, 0.5)
    .name('Orbit spacing')
    .onChange(() => bodies.relayout())
  scale
    .add(state, 'trueDistances')
    .name('True-scale distances')
    .onChange(() => {
      // Exact proportional orbit radii (experts' view). Re-frame the camera
      // since the system size changes dramatically between modes.
      bodies.relayout()
      onFitView()
    })
  scale.open()

  // --- Appearance --------------------------------------------------------
  const look = gui.addFolder('Appearance')
  look
    .add(state, 'sunBrightness', 0, 3, 0.05)
    .name('Sun glow')
    .onChange((v) => {
      // Glow controls bloom strength only — it must NOT brighten the scene
      // light, or planets would cross the bloom threshold and wash out.
      scene.bloom.strength = v
    })
  look
    .add(state, 'showOrbits')
    .name('Orbit paths')
    .onChange((v) => bodies.setOrbitsVisible(v))
  look
    .add(state, 'showLabels')
    .name('Labels')
    .onChange((v) => bodies.setLabelsVisible(v))
  look
    .add(state, 'showStars')
    .name('Starfield')
    .onChange((v) => {
      scene.starfield.visible = v
    })

  // --- Camera ------------------------------------------------------------
  const cam = gui.addFolder('Camera')
  cam
    .add(state, 'focus', bodies.names)
    .name('Focus on')
    .onChange((name) => onFocus(name))
  cam.add({ reset: onResetView }, 'reset').name('Reset view')
  cam.open()

  // --- Playground: deform a planet's orbit live --------------------------
  const play = gui.addFolder('Playground')
  play.close()
  const targetCtl = { planet: bodies.planets[2].el.name } // default: Earth
  play.add(targetCtl, 'planet', bodies.planets.map((p) => p.el.name)).name('Planet')

  const tweak = {
    eccentricity: bodies.planets[2].live.e,
    inclinationDeg: (bodies.planets[2].live.i * 180) / Math.PI,
  }
  const current = () => bodies.planets.find((p) => p.el.name === targetCtl.planet)

  const eCtl = play
    .add(tweak, 'eccentricity', 0, 0.7, 0.005)
    .name('Eccentricity')
    .onChange((v) => {
      current().live.e = v
      bodies.relayout()
    })
  const iCtl = play
    .add(tweak, 'inclinationDeg', 0, 45, 0.5)
    .name('Inclination°')
    .onChange((v) => {
      current().live.i = (v * Math.PI) / 180
      bodies.relayout()
    })

  // Keep the playground sliders in sync when the target planet changes.
  play.controllers
    .find((c) => c.property === 'planet')
    ?.onChange(() => {
      const p = current()
      tweak.eccentricity = p.live.e
      tweak.inclinationDeg = (p.live.i * 180) / Math.PI
      eCtl.updateDisplay()
      iCtl.updateDisplay()
    })

  return gui
}
