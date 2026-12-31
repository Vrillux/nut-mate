# Changelog

**English** · [Italiano](CHANGELOG.it.md)

## 1.4.1

Robertson drive.

### New

- **Robertson**: the square drive joins hex socket, Torx, Phillips and slot, on every head with a socket and on set screws. Sizes go from #00 to #4, and nut-mate picks the one normally used for your screw: #2 for M5, #3 for M6, #4 for M8. In Advanced mode you can choose another size or type the side of the square.
- **Seed**: the new tag is `ROB`, for example `V-M5-L20-SVA-ROB-F4-S`.

The socket has the same clearance and the same cone-shaped bottom as the hex one. It is checked by the tests but not printed yet: if you have a Robertson screwdriver, tell me how it fits. Existing seed codes give the same parts as before.

## 1.4.0

Cut a model in two and screw it back together.

### New

- **Joint tab**: load an STL and nut-mate cuts it in two, with a threaded stud on the lower half and the matching hole in the upper one. You download one STL or 3MF with both halves already turned the right way.
- **Cut preview**: an orange plane shows where the cut goes, with the outline of the cut and the place of the screw. It turns red when the screw does not fit. The Whole and Split buttons show the model before and after.
- **Best screw and spot**: one button picks the largest screw that leaves enough wall around the hole, and puts it where there is the most material. If nothing fits at that height, it moves the cut to the nearest height that works.
- **Without a model**: the same tab gives you the stud and the hole shape as two files, in STL, 3MF or STEP, to use in your slicer or CAD.
- **Seed**: joints have their own tag, `G`. The code holds the screw size, not the model.

The model is read in your browser and is not sent anywhere. M8, M10 and M12 joints were tested in print with a 0.4 mm nozzle and 4 walls. All the new texts are in the five languages, and existing seed codes give the same parts as before.

## 1.3.0

Threads that grip better, cleaner sockets, much lighter files and a round of fixes.

### Improved

- **Lighter files**: STL and 3MF files are now up to 20 times smaller with the same thread. An M3 × 100 screw for a 0.2 mm nozzle goes from 184 MB to about 8 MB, and an M8 × 30 from 5.6 MB to 0.6 MB.
- **Smoother nut threads**: the thread inside nuts had tiny teeth, up to 0.12 mm (0.25 mm on multi-start threads). It now follows the theoretical shape within a few hundredths.
- **Better grip**: with a 0.4 mm nozzle the thread clearance goes from 0.3 to 0.25 mm, so more of the thread engages. M8 and M5 screws and nuts were tested in print. If your printer runs tight, set 0.3 in Advanced mode. Bearings and the other nozzles have not changed.
- **Cleaner sockets**: the bottom of the hex, Torx, Phillips and slot recess is now a cone, like a drilled hole. Screws print head down, and a flat bottom let loose strands fall into the hole. No supports needed.
- **Threaded length**: it follows the screw size when you change it, unless you typed it by hand. Cylinder, button and countersunk heads now have the longer thread their standard asks for.
- **Custom sizes**: a custom inch or trapezoidal diameter takes its proportions and pitch from its own system. Choosing "Custom" from the menu keeps the dimensions you had.
- **Bearings**: sizes that do not fit the chosen nozzle are greyed out in the menu.

### Fixed

- The page stopped working in browsers without 3D graphics (WebGL). You can now download the parts there too, just without the preview.
- Some seeds stopped the page or produced a broken file.
- Switching nozzle in Advanced mode could leave a drive too large for the head.
- Changing the clearance by hand made the page forget the nozzle.
- Going from a custom clearance back to Standard could leave a bearing with too little clearance.
- The description named a standard even when the part did not follow it.
- Values outside the limits, and washers with a hole wider than the washer, now show a message instead of a wrong part.

Seed codes still work, with two differences. Codes with the 0.4 mm nozzle profile (`F4`) now use the 0.25 mm clearance: to match a part you printed before, add `-gi0.3` at the end. Codes for screws with a cylinder, button or countersunk head give a longer thread when the screw is not fully threaded.

## 1.2.1

Hotfix: custom sizes are easier to use, plus a few bug fixes.

### Improved

- **Custom sizes**: in Advanced mode you can type over any dimension, and the menu switches to "Custom" by itself. This works for screws, heads, nuts, washers and bearings. Before, some fields stayed locked until you picked "Custom" from the menu.
- To go back to the standard, choose the size again. The thread keeps its name: a taller M8 nut is still an M8 nut.
- The explanation next to Size now covers this, in all five languages.

### Fixed

- The hole, outer diameter and width of a bearing looked locked, with no hint on how to change them.
- Typing a standard diameter by hand now gives the standard part. With inch threads it used the metric proportions.
- Choosing a pitch from the menu also resets the number of starts. It could stay on a value typed earlier.

Seed codes have not changed: the ones you already shared give the same parts.

## 1.2.0

Screws that fold, no glue needed, and three new languages.

### New

- **Foldable screw**: with "Screw in two halves" on, you can now choose how the halves join. The foldable one prints as one piece, head to head, with only the first layer connecting the halves. Fold it closed and screw the nut on: that is what holds it together.
- The hinge leaves the drive free. If there is no room for it, as on the smallest heads, you get two halves to glue and the page tells you.
- The gap between the two heads comes from real prints: M8 hex and cylinder head screws with a 0.4 mm nozzle close, take the nut and open again without breaking.
- **French, Spanish and German**, on top of English and Italian: settings, explanations, warnings and file names. Choose from a menu at the top. The page opens in your browser's language if it is one of the five, otherwise in English.
- New seed code `PG`, for example `V-M8-L30-ESA-BRU-F4-S-PG`.

## 1.1.2

Screws that print lying flat.

### New

- **Screw in two halves**: splits screws, set screws and threaded rods lengthwise and lays both halves on the plate. The layers run along the screw instead of across it, so it is harder to snap. No supports needed.
- From about M6 up, the halves have holes for pieces of 1.75 mm filament that keep them aligned while the glue dries. The page tells you how many you need and how long.
- New seed code `DM`, for example `V-M8-L30-ESA-BRU-F4-S-DM`.

### Fixed

- In Advanced mode, a seed could keep the thread length of the previous screw. It now always gives the same part.

## 1.1.0

Bearings, better threads and a plate to test your printer.

### New

- Bearing tab with three types: classic (two interlocking rings), roller (captive rollers) and plain bushing. Classic and roller bearings come off the printer already assembled, with no supports.
- 20 standard bearing sizes from 623 to 6806 and 12 bushings with bores from 3 to 30 mm, plus custom sizes. With a 0.4 mm nozzle the roller type starts at 625.
- Bearings export to STL, 3MF and STEP, and have their own seeds, such as `C-608-RUL-F4-S`.
- Warnings when the rollers are too thin, too far apart or do not fit the chosen nozzle.
- [testbenchmark.3mf](testbenchmark.3mf), a plate with bearings, screws and nuts at three clearances each. The [README](README.md#test-your-printer-first) explains how to read it.

### Improved

- Thread clearance is now the same on crests, roots and flanks. Before, the flanks got only half of it, or a quarter on trapezoidal threads.
- With FDM profiles, less of the nut thread is trimmed on fine pitches, so more of it engages.
- A small 45° fillet under the head strengthens the point where printed screws tend to snap.
- Button heads and, with FDM profiles, hex heads start at 45°, so the edge does not hang over the first layer.
- With FDM profiles, drives have a small lead-in and countersunk heads a small edge chamfer, to make up for elephant's foot.
- The washer hole is chamfered on both sides.

### Printed so far

With a 0.4 mm nozzle: 608 classic from 0.25 to 0.40 mm (0.30 turned best), 608 roller at 0.20 and 0.25 mm (0.20 turned best), 6803 classic at 0.30 mm, and M4, M6, M8 and TR8 screws with their nuts. The other sizes and nozzles are calculated, not printed.

### Upgrading

Seeds from 1.0 still work. The parts come out slightly different because of the new threads.

## 1.0.0

First version: screws, nuts, washers and threaded rods in STL, 3MF and STEP.
