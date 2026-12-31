# nut-mate

**English** · [Italiano](README.it.md)

Generator of 3D-printable screws, nuts, washers, threaded rods and bearings. Choose a size, check the part and download it as STL, 3MF or STEP. It can also cut a model of yours in two and add a screw joint. It runs in the browser, with nothing to install, in English, Italian, French, Spanish and German.

![The nut-mate interface with an M10 screw, its nut and washer](docs/interface.png)

**[Try the demo](https://vrillux.github.io/nut-mate/)** · [What's new in 1.4.1](CHANGELOG.md)

**Also an OrcaSlicer plugin**: nut-mate opens in its own tab inside the slicer and adds the part to the plate. [See the plugin and how to install it](orcaslicer/README.md).

## Cut a model, screw it back together

Is a model too tall for your printer, or easier to print in two pieces? Load its STL in the **Joint** tab and nut-mate cuts it in two, with a threaded stud on the lower half and the matching hole in the upper one. An orange plane shows where the cut goes. You can move it yourself, or press one button to find the best screw and the best spot. Print the two halves and screw them together: they line up again, without glue.

| Choose where to cut | Check the two halves |
|---|---|
| ![The Joint tab with a tower and the orange plane that shows the cut](docs/joint-cut.png) | ![The same tower split in two, with the threaded stud between the halves](docs/joint-split.png) |

You get a single STL or 3MF with both halves already turned the right way. Print with at least 4 walls; the thread needs no supports. The model stays on your computer.

## What it does

- **True helical threads**: ISO metric (M2–M30), UNC and UNF (#4 to 1"), trapezoidal (TR8–TR40). Left-handed and multi-start too.
- **Heads**: hex, cylinder, button, countersunk. Plus set screws and threaded rods.
- **Drives**: hex socket, Torx, Robertson (square), Phillips and slot. With FDM profiles the bottom of the socket is a cone, so it prints head down without supports.
- **Bearings**: classic and roller, printed already assembled, plus plain bushings. Sizes from 623 to 6806, or your own.
- **Print profiles**: 0.2 / 0.4 / 0.6 / 0.8 mm nozzles and resin, each with its own clearance. With FDM profiles the nut shape adapts to printing too.
- **Screws in two halves**: split lengthwise and printed lying flat, so the layers run along the screw and it is harder to snap. Two halves to glue, or a **foldable screw** that prints as one piece: fold it shut and the nut holds it closed.
- **Screw joints**: cut an STL in two and screw the halves back together. Without a model, the same tab gives you the stud and the hole shape as two files, to use in your slicer or CAD.
- **Kits**: screw, nut and washer in a single file.
- **Three formats**: STL and 3MF for slicers, STEP for CAD. STEP files contain real surfaces (planes, cylinders, helical flanks) instead of triangles, so you can measure and edit them.
- **Warnings** when the pitch is too fine or the thread barely engages.
- **Two modes**: Standard with the essentials, Advanced to change every dimension.
- **Built-in explanations**: the “i” next to each setting says what it does.
- **Five languages**: settings, explanations, warnings and file names are all translated. The page opens in your browser's language, and you can change it from the menu at the top.
- **Seed**: a readable code that reproduces the exact configuration.

| Threads | Heads and drives |
|---|---|
| ![ISO metric, UNC and trapezoidal threads](docs/threads.png) | ![Six screw shapes with the five drives](docs/heads.png) |

The foldable screw: it prints flat, you fold it shut and the nut holds it closed, without glue.

![A foldable screw as printed, half folded, and closed with its nut](docs/foldable.png)

Advanced mode, with the explanation of a setting open:

![Advanced mode with the Drive explanation open and a Torx screw](docs/advanced.png)

## Bearings

![Classic bearing, roller bearing and plain bushing; the first two are cut open to show the inside](docs/bearings.png)

They print flat, in one piece and without supports. When the print is done, turn the inner ring gently until it comes free. The rings are cut open only in the picture.

| Type | How it works | Sizes with a 0.4 mm nozzle | Clearance with a 0.4 mm nozzle |
|---|---|---|---|
| Classic | two interlocking rings that slide | 20, from 623 to 6806 | 0.30 mm |
| Roller | captive rollers between two rings | 14, from 625 to 6806 | 0.20 mm |
| Plain bushing | a smooth ring for a shaft | 12, bores from 3 to 30 mm | 0.30 mm in the bore |

![The Bearing tab with a 608 roller bearing](docs/bearing-tab.png)

## Test your printer first

[testbenchmark.3mf](testbenchmark.3mf) is a plate for finding the clearance that suits your printer. It is made for a 0.4 mm nozzle, takes up about 100 × 94 mm and prints in roughly an hour and a half. It has no printer or filament in it: open it and choose yours.

The notches on the side tell the parts apart. For bearings, two notches is the value nut-mate suggests. For screws and nuts it now suggests 0.25 mm, between one and two notches.

| Parts | 1 notch | 2 notches | 3 notches |
|---|---|---|---|
| 608 classic bearing | 0.25 mm | 0.30 mm | 0.35 mm |
| 608 roller bearing | 0.15 mm | 0.20 mm | 0.25 mm |
| M8 × 16 screw and nut | 0.2 mm | 0.3 mm | 0.4 mm |

There is also an M5 screw with its nut, unmarked, at 0.3 mm: it checks the finer thread and whether a 3 mm hex key goes into the head.

Pair each screw with the nut that has the same number of notches. Choose the smallest clearance that turns freely without wobbling, then enter it in Advanced mode: it is called Thread clearance for screws and nuts, Running clearance for bearings.

In OrcaSlicer each part keeps its own settings: 3 walls, 100% infill, no supports, and 0.12 mm layers for the bearings. In other slicers, check them and set them by hand if needed.

## Run it on your computer

There is nothing to build. Download the project and open `index.html` in your browser, or start a small server:

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

## The seed

Each setting has a short tag, and the tags are joined by dashes. They come from Italian words and are the same in every language, so a seed works for everyone:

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
| Part | `V` screw · `T` screw, Head tab open · `D` nut · `R` washer · `C` bearing · `G` joint |
| Head | `ESA` hex · `CIL` cylinder · `BOM` button · `SVA` countersunk · `GRA` set screw · `BAR` threaded rod |
| Drive | `BRU` hex socket · `TRX` Torx · `ROB` Robertson · `CRO` Phillips · `TAG` slot · `NOI` none |
| Bearing | `CLA` classic · `RUL` roller · `BOC` plain bushing |
| Profile | `F2` `F4` `F6` `F8` nozzle · `RES` resin · `NOM` nominal · `PER` custom |
| Mode | `S` Standard · `A` Advanced |
| Options | `SX` left-handed · `TF` fully threaded · `KD` with nut · `KR` with washer · `DM` in two halves · `PG` foldable |

Only what differs from the standard is added, at the end, as a tag followed by a value in millimeters. For example `hd7` is a 7 mm high nut and `gi0.3` a 0.3 mm clearance. Decimals use a point.

| Setting | Tags |
|---|---|
| Size | `M8` `TR8x8` metric and trapezoidal · `UNC1/4` `UNF#10` inch · `MD9` `UNCD7` `UNFD7` `TRD9` custom diameter |
| Thread | `p` pitch · `pr` starts · `fil` threaded length |
| Head | `ch` wrench size · `ht` head height · `dt` head diameter |
| Drive | `u` tool size, such as `u5`, `uT25` or `u2` for Robertson #2 (`uX` custom) · `ua` `ub` recess: hex key size or Robertson square (`ua` only), Torx A and B, Phillips span and arm, slot width and length · `pi` depth |
| Nut | `cd` wrench size · `hd` height |
| Washer | `rf` hole · `re` outer diameter · `rs` thickness |
| Bearing size | `608` standard · `9x24x7` your own hole × outer diameter × width |
| Bearing | `gr` running clearance · `gf` bore clearance · `me` outer oversize · `dr` roller diameter · `nr` number of rollers |
| Joint | `sp` how far the stud sticks out · `in` part inside the model |
| Print | `gi` thread clearance · `q` mesh quality, `q48` or `q96` |

| Example | Part |
|---|---|
| `V-M8-L40-CIL-BRU-F4-A-fil20-gi0.3` | M8 × 40 cylinder head screw, 20 mm of thread, 0.3 mm clearance |
| `V-M8-L30-ESA-NOI-F4-S-KD-PG` | M8 × 30 foldable screw with its nut |
| `D-M8-L30-ESA-NOI-F4-S-hd7` | M8 nut, 7 mm high |
| `G-M10-L30-CIL-BRU-F4-S-sp15` | M10 joint, stud sticking out by 15 mm |
| `C-608-RUL-F4-S` | 608 roller bearing |
| `C-8x12x10-BOC-F4-S` | plain bushing for an 8 mm shaft |

A nut, washer or joint seed also carries the length, head and drive of the screw. A joint seed holds the screw size, not your model or where it is cut. A bearing seed is shorter: size, type, profile and mode. From 1.3.0 the `F4` profile uses a 0.25 mm thread clearance: add `gi0.3` to match screws and nuts made with an earlier version.

To load a seed, paste it in the "Import / export" section.

## How it is made

| File | Contents |
|---|---|
| `index.html` | interface, 3D preview and seed |
| `i18n.js`, `i18n.fr.js`, `i18n.es.js`, `i18n.de.js` | English, French, Spanish and German texts. Spotted a clumsy translation? Tell me or fix it there |
| `gen.js` | size tables and geometry, no dependencies |
| `cut.js` | cuts an STL model in two and joins the stud and the hole to the halves, no dependencies |
| `export.js` | 3MF and STEP export, no dependencies |
| `orcaslicer/` | presentation of the OrcaSlicer plugin, with its images |
| `tests/` | mesh, cut, export, translation and page checks (open `tests/page.html` from a local server) |
| `vendor/` | three.js and fonts, included in the project |

Code comments are in Italian. `gen.js` also works on its own, in the browser (`Gen`) or in Node:

```js
const Gen = require('./gen.js');
const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8');
const nut = Gen.nut({ ...m8, N: 96, g: 0.25, nozzle: 0.4, form: 'iso', starts: 1 });
require('fs').writeFileSync('nut-m8.stl', Buffer.from(Gen.stl(nut, 'M8 nut')));
```

`export.js` adds 3MF and STEP to `Gen`:

```js
require('./export.js');
const p = { ...m8, g: 0.25, nozzle: 0.4, form: 'iso', starts: 1 };
require('fs').writeFileSync('nut-m8.step', Gen.step([{ kind: 'nut', p }], 'M8 nut'));
```

The tests generate parts in every size, check that each mesh is watertight, that each STEP solid is closed and that every text is translated:

```bash
npm test
```

## Limits

- Joints need an STL model, and the cut is always flat and horizontal, with the stud on the lower half. To cut in another direction, turn the model first and save it again. If the surface of the model has holes, you get a warning: check the slicer preview before printing.
- Profile clearances are starting values: they vary with printer and material. Print the [test plate](#test-your-printer-first) first.
- Bearings are for slow rotation and light loads, not for motors or safety parts.
- With a 0.4 mm nozzle I have printed the 608 classic, the 608 roller, the 6803 classic, M4, M5, M6, M8 and TR8 screws with their nuts, an M8 screw in two halves, two foldable M8 screws (hex and cylinder head) and M8, M10 and M12 joints. The new 0.25 mm thread clearance has been printed on M5, M8 and the joints; the other threads were printed at 0.3 mm. The other sizes and nozzles, and the Robertson drive, are calculated and checked by the tests, but not printed yet.
- Dimensions follow ISO and ASME standards, but some are simplified, such as Phillips drives and the heads of the smallest inch screws. The Robertson socket has straight sides, while the real one is slightly tapered.
- Glued halves have holes from about M6 up for 1.75 mm filament pins that keep the halves aligned. Foldable screws need no glue, but only the nut or a threaded hole keeps them closed. If your slicer puts the seam in the gap between the two heads, block it there with seam painting, so the halves don't stick together. STEP files always contain the whole screw.
- STEP is not available for a model cut in two. For the other parts it needs a threaded length of at least 1.6 pitches. On very thin nuts and heads the corner chamfer differs slightly from the STL.
- Printed parts do not replace metal fasteners where there are loads or safety risks.

## Privacy

nut-mate collects no data and uses no cookies. Everything happens in your browser, and a model you load never leaves your computer. The browser stores only the language, the file format and the choice between Standard and Advanced.

## License

[MIT](LICENSE). The files you generate are yours to use, sell and share.

## Third-party components

three.js (MIT), Inter and Libre Caslon Text (SIL OFL 1.1). Details in [THIRD_PARTY.md](THIRD_PARTY.md) (in Italian).
