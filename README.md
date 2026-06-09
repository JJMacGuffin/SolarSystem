# Solar System Simulator

An interactive 3D solar system in the browser. Planets follow stable
**Keplerian orbits** computed from real orbital elements, rendered with
[Three.js](https://threejs.org) — glowing bloom-lit sun, procedural planet
surfaces, Saturn's ring, and a starfield. A control panel lets you scrub time,
rescale the system, toggle layers, follow any planet, and even deform orbits.

## Quick start (Docker)

No toolchain needed beyond Docker:

```bash
docker build -t solar-system .
docker run --rm -p 8080:80 solar-system
```

Then open <http://localhost:8080>.

The image is a tiny nginx container serving a pre-built static bundle, so it
starts instantly and behaves identically on any machine.

## Local development

Requires Node.js 20+.

```bash
npm install
npm run dev      # Vite dev server with hot reload (prints a localhost URL)
npm run build    # produce the static bundle in dist/
npm run preview  # serve the built bundle locally
```

## Controls

| Control | What it does |
| --- | --- |
| **Time → Speed** | Simulated days per real second |
| **Time → Pause** | Freeze / resume motion |
| **Scale → Planet size (×true)** | Uniform magnification of every body. At `1` all sizes (Sun included) are exact-scale; higher only magnifies, never distorting proportions |
| **Scale → Orbit spacing** | Compress / expand the gaps between orbits |
| **Scale → True-scale distances** | Switch to exact proportional orbit radii (scientifically correct spacing; inner planets cluster near the Sun) |
| **Appearance → Sun glow** | Bloom strength of the Sun (does not brighten the scene) |
| **Appearance → Orbit paths / Labels / Starfield** | Toggle each layer |
| **Camera → Focus on** | Smoothly follow the Sun or any planet |
| **Camera → Reset view** | Return to the default overview |
| **Playground** | Live-deform a chosen planet's eccentricity / inclination |

Drag to orbit the camera, scroll to zoom.

## How it works

- `src/kepler.js` — solves Kepler's equation each frame for perfectly stable,
  drift-free orbits.
- `src/data/planets.js` — orbital elements and physical data per body.
- `src/bodies.js` — builds meshes, orbit lines, ring, labels, and the display
  scaling that keeps both inner and outer planets visible.
- `src/scene.js` — renderer, camera, lights, and the bloom post-processing.
- `src/controls.js` — the lil-gui panel.
- `src/main.js` — wires it together and runs the animation loop.

## Using real planet textures (optional)

By default planet surfaces are generated procedurally so the project ships
self-contained with no third-party assets. To use photographic maps, drop
equirectangular images into `public/textures/` and reference them from
`src/data/planets.js` (add a `texture` field and load it in `bodies.js`).
Sources such as NASA's [SVS](https://svs.gsfc.nasa.gov/) provide suitable maps —
check each asset's license before bundling.
