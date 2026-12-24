# nut-mate

**English** · [Italiano](README.it.md)

Generator of 3D-printable screws, nuts, washers and threaded rods. Choose a size, check the part and download it as STL, 3MF or STEP. It runs in the browser, with nothing to install.

![The nut-mate interface with an M10 screw, its nut and washer](docs/interface.png)

**[Try the demo](https://vrillux.github.io/nut-mate/)**

## What it does

- **True helical threads**: ISO metric (M2–M30), UNC and UNF (#4 to 1"), trapezoidal (TR8–TR40). Left-handed and multi-start too.
- **Heads**: hex, cylinder, button, countersunk. Plus set screws and threaded rods.
- **Drives**: hex socket, Torx, Phillips and slot.
- **Print profiles**: 0.2 / 0.4 / 0.6 / 0.8 mm nozzles and resin, each with its own clearance. With FDM profiles the nut shape adapts to printing too.
- **Kits**: screw, nut and washer in a single file.
- **Three formats**: STL and 3MF for slicers, STEP for CAD. STEP files contain real surfaces (planes, cylinders, helical flanks) instead of triangles, so you can measure and edit them.
- **Warnings** when the pitch is too fine or the thread barely engages.
- **Two modes**: Standard with the essentials, Advanced to change every dimension.
- **Built-in explanations**: the “i” next to each setting says what it does.
- **English and Italian**, with a button to switch language.
- **Seed**: a readable code that reproduces the exact configuration.

| Threads | Heads and drives |
|---|---|
| ![ISO metric, UNC and trapezoidal threads](docs/threads.png) | ![Six screw shapes with the four drives](docs/heads.png) |

Advanced mode, with the explanation of a setting open:

![Advanced mode with the Drive explanation open and a Torx screw](docs/advanced.png)

## Run it on your computer

There is nothing to build. Download the project and open `index.html` in your browser, or start a small server:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## The seed

Each setting has a short tag, and the tags are joined by dashes. They come from Italian words and are the same in both languages, so a seed works for everyone:

```
V-M8-L30-CIL-BRU-F4-S
│ │  │   │   │   │  └ Standard mode
│ │  │   │   │   └ profile: 0.4 mm nozzle
│ │  │   │   └ drive: hex socket
│ │  │   └ cylinder head
│ │  └ length 30 mm
│ └ size
└ part: screw
```

| Setting | Tags |
|---|---|
| Part | `V` screw · `T` screw, Head tab open · `D` nut · `R` washer |
| Head | `ESA` hex · `CIL` cylinder · `BOM` button · `SVA` countersunk · `GRA` set screw · `BAR` threaded rod |
| Drive | `BRU` hex socket · `TRX` Torx · `CRO` Phillips · `TAG` slot · `NOI` none |
| Profile | `F2` `F4` `F6` `F8` nozzle · `RES` resin · `NOM` nominal · `PER` custom |
| Mode | `S` Standard · `A` Advanced |
| Options | `SX` left-handed · `TF` fully threaded · `KD` with nut · `KR` with washer |

Dimensions changed by hand are added at the end: `hd7`, for example, is a 7 mm high nut. To load a seed, paste it in the "Import / export" section.

## How it is made

| File | Contents |
|---|---|
| `index.html` | interface, 3D preview and seed |
| `i18n.js` | English texts |
| `gen.js` | size tables and geometry, no dependencies |
| `export.js` | 3MF and STEP export, no dependencies |
| `tests/` | mesh, export and translation checks |
| `vendor/` | three.js and fonts, included in the project |

Code comments are in Italian. `gen.js` also works on its own, in the browser (`Gen`) or in Node:

```js
const Gen = require('./gen.js');
const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8');
const nut = Gen.nut({ ...m8, N: 96, g: 0.3, nozzle: 0.4, form: 'iso', starts: 1 });
require('fs').writeFileSync('nut-m8.stl', Buffer.from(Gen.stl(nut, 'M8 nut')));
```

`export.js` adds 3MF and STEP to `Gen`:

```js
require('./export.js');
const p = { ...m8, g: 0.3, nozzle: 0.4, form: 'iso', starts: 1 };
require('fs').writeFileSync('nut-m8.step', Gen.step([{ kind: 'nut', p }], 'M8 nut'));
```

The tests generate parts in every size, check that each mesh is watertight, that each STEP solid is closed and that every text is translated:

```bash
npm test
```

## Limits

- Profile clearances are starting values: they vary with printer and material. Print a test screw and nut first.
- Dimensions follow ISO and ASME standards, but some are simplified, such as Phillips drives and the heads of the smallest inch screws.
- STEP needs a threaded length of at least 1.6 pitches. On very thin nuts and heads the corner chamfer differs slightly from the STL.
- Printed parts do not replace metal fasteners where there are loads or safety risks.

## Privacy

nut-mate collects no data and uses no cookies. Everything happens in your browser, which stores only the language, the file format and the choice between Standard and Advanced.

## License

[MIT](LICENSE). The files you generate are yours to use, sell and share.

## Third-party components

three.js (MIT), Inter and Libre Caslon Text (SIL OFL 1.1). Details in [THIRD_PARTY.md](THIRD_PARTY.md) (in Italian).
