# Drawing-to-Model Lab

An interactive architecture learning tool by Prakash Saud. Move a section plane through an original L-shaped pavilion and connect the 3D cutaway to its floor plan and architectural section.

## Run

Requires Node.js 22 or newer. No packages, API keys or build step.

```sh
npm start
```

Open **http://127.0.0.1:8021**. Stop with Ctrl+C. Set `PORT` to use a different port. The preview server binds only to your own machine.

## Multi-floor builder (new)

Open **builder.html** (linked prominently from the home page) to turn your own house drawings into a stacked 3D model:

1. One card per floor — Ground, First, Second, Third, and **Add floor** for more (remove floors you don't need). Upload that floor's plan image (PNG/JPG/WebP; convert PDF/DWG pages to an image first).
2. Click the plan's **outside corners in order** to trace the footprint (Undo / Clear / Use rectangle helpers included).
3. Enter the **known overall width in metres** (leftmost to rightmost traced corner) to calibrate scale, and the **floor height**.
4. Upload the four **elevations — Front, Back, Left, Right** — as reference, and enter each one's window count across (per floor) and rows. Those windows are placed on that facade of every floor; a main door is placed at the centre of the ground-floor front.
5. **Generate 3D model** stacks the extruded floors with slabs, walls, windows/door and roof. Drag to orbit, scroll/pinch to zoom, toggle individual floors on/off. **Sample house** loads a 3-storey example instantly so you can see the result before uploading anything.

This is a **guided trace**, not magic auto-BIM: the app does not read or recognise your drawings by itself — no OCR/AI. You supply the corners, known width, heights and window counts; it builds an accurate massing model from those. Interior walls, stairs, sloping roofs and exact opening positions from elevations are not inferred. Floors are aligned by their traced min corner, so trace each plan in the same orientation. Uploads stay in the browser tab and are lost on refresh.

## Explore

- Drag the model to orbit; scroll or use buttons to zoom.
- Move the section slider from the front façade to the rear wing.
- Try Windows, Doorway and Rear wing presets to compare intersections.
- Toggle the roof, cutting plane and cutaway independently.
- Preview and export a white-background drawing sheet as PNG (2880 × 1000 pixels) or vector SVG. The Print / Save PDF option opens a printable sheet; use its print button and select Save as PDF. Browser popup settings may need to allow that window.
- All controls work with a keyboard. Dialogs close with Escape, their close button or a click outside. Reduced-motion preferences are respected.

## Geometry

### Build from an uploaded plan

1. Expand **Upload drawings** and choose a PNG, JPEG or WebP floor plan (maximum 15 MB / 24 megapixels).
2. Enter a known distance in metres, and mark its two endpoints on the image.
3. Choose **Trace outside corners** and click the outside wall boundary in order. Edges snap horizontal/vertical. Leave the last corner aligned with the first so the closing edge is also orthogonal. Do not repeat the first point.
4. Optionally load an elevation for reference. Read and enter its wall height, plus the desired wall thickness.
5. Choose **Build traced model**. The viewer, plan, section, dimensions and export switch to the custom geometry. Restore demo returns to the original pavilion without clearing the trace.

This is a **guided massing workflow**, not automatic image-to-BIM conversion. It builds one storey with outside walls and footprint-shaped floor/flat roof slabs. Openings, interior walls, sloping roofs, curved/diagonal boundaries and holes are not inferred. Elevation images are references only. No OCR or AI service is used. Uploads and traces remain in this browser tab and are lost on refresh. PDF/DWG inputs are not currently supported; convert a PDF page to an image first.

The sample `tests/fixtures/rectangular-plan.png` has a 6 m labelled width for trying the workflow. Image click precision affects the result: always compare generated dimensions with the source drawing.

### Demonstration pavilion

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

The upload/export update was checked by loading a sample image, calibrating it, tracing four corners, building custom geometry, and downloading both demonstration and custom drawing sheets as PNG. SVG download was verified separately. Geometry tests also cover scale conversion, concave footprint slab areas, reversed outline winding, invalid/self-crossing outlines and switching between models.

`docs/ci-example.yml` contains the automated check workflow. It is not enabled: the GitHub connection used to publish this repository lacks workflow-write permission. The commands above run locally without that permission.

## Files

| File | Responsibility |
| --- | --- |
| `model.js` | Pure solid geometry, projection and intersections |
| `drawings.js` | SVG architectural drawing rendering |
| `renderer.js` | Depth-tested WebGL spatial model |
| `tracing.js` | Validated orthogonal footprint-to-solid conversion |
| `upload.js` | Local image upload, calibration and tracing workflow |
| `builder.html` / `builder.js` / `builder.css` | Multi-floor builder page: per-floor plan upload + trace, four elevations, stacked 3D canvas |
| `builder-core.js` | Pure multi-floor geometry: calibration, stacking, facade window/door placement (tested in `builder.test.js`) |
| `export.js` | Printable drawing-sheet preview, PNG and SVG downloads |
| `app.js` | Controls, camera interaction, dialogs and export |
| `styles.css` | Responsive dark studio interface |
| `server.js` | Allowlisted local preview server |

The browser makes no external requests. No analytics, accounts or uploaded data. SVG exports are generated locally.

## Authorship and next steps

Created for Prakash Saud's architecture and coding practice with AI assistance. This repository documents the implemented behaviour and assumptions instead of claiming completed professional commissions.

Future work: doors/windows and interior-wall editing, saved projects, a second vertical cut direction and a validated CAD model-import format. Automatic reconstruction from scanned plans and elevations would require a separate recognition and verification pipeline.
