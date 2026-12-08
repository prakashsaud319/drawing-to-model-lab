# Drawing-to-Model Lab

An interactive architecture learning tool by Prakash Saud. Move a section plane through an original L-shaped pavilion and connect the 3D cutaway to its floor plan and architectural section.

## Run

Requires Node.js 22 or newer. No packages, API keys or build step.

```sh
npm start
```

Open **http://127.0.0.1:8021**. Stop with Ctrl+C. Set `PORT` to use a different port. The preview server binds only to your own machine.

## Explore

- Drag the model to orbit; scroll or use buttons to zoom.
- Move the section slider from the front façade to the rear wing.
- Try Windows, Doorway and Rear wing presets to compare intersections.
- Toggle the roof, cutting plane and cutaway independently.
- Export a vector SVG sheet containing the plan, current section and front elevation.
- All controls work with a keyboard. Dialogs close with Escape, their close button or a click outside. Reduced-motion preferences are respected.

## Geometry

The original demonstration pavilion combines a 12 × 6 m main wing and a 4 × 3 m rear wing (84 m² footprint). Walls are 240 mm thick and 3.20 m high. The floor slab is 160 mm; the roof slab is 180 mm.

Doors and windows are actual voids created by splitting wall solids, not shapes painted on top. A section is the exact intersection of those axis-aligned solids and a vertical Y plane. Plan geometry intersects walls at Z = 1.20 m. The front elevation is a fixed reference and deliberately does not change when the section moves.

3D views use an orthographic camera projection and depth-tested WebGL rendering. This is a lightweight architectural viewer, not a general mesh/BIM engine. WebGL is required for the spatial model; a message explains its absence on unsupported devices while the SVG drawings and controls remain available. The section and plan are calculated independently of 3D display settings.

No room dimensions, environmental performance or construction compliance are implied. Frames, glazing, foundations and fixtures are omitted. Drawings have no fixed print scale. This model is not a reconstruction of an existing student submission or a construction document.

## Checks

```sh
npm test
npm run check
```

Tests cover opening subtraction, doorway/window geometry, cut boundaries, clipping volume, the 84 m² footprint, numerical integration of section areas, camera distance preservation, and invalid geometry.

Browser checks also covered section presets, camera controls, keyboard slider endpoints, modal dismissal, SVG download and a 390 px layout without horizontal overflow. The exported SVG was parsed as XML. These checks do not imply validation on every device or browser.

`docs/ci-example.yml` contains the automated check workflow. It is not enabled: the GitHub connection used to publish this repository lacks workflow-write permission. The commands above run locally without that permission.

## Files

| File | Responsibility |
| --- | --- |
| `model.js` | Pure solid geometry, projection and intersections |
| `drawings.js` | SVG architectural drawing rendering |
| `renderer.js` | Depth-tested WebGL spatial model |
| `app.js` | Controls, camera interaction, dialogs and export |
| `styles.css` | Responsive dark studio interface |
| `server.js` | Allowlisted local preview server |

The browser makes no external requests. No analytics, accounts or uploaded data. SVG exports are generated locally.

## Authorship and next steps

Created for Prakash Saud's architecture and coding practice with AI assistance. This repository documents the implemented behaviour and assumptions instead of claiming completed professional commissions.

Future work: a second vertical cut direction, guided exercises, and a validated model-import format. A more general renderer would be appropriate before adding arbitrary intersecting or curved geometry.
