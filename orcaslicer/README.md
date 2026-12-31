# nut-mate for OrcaSlicer

Need a screw you don't have at home, or a size you can't find? nut-mate generates 3D-printable screws, nuts, washers and bearings in its own tab inside OrcaSlicer. Pick a size, check the part in 3D and add it to the plate. It can also cut a model in two and add a screw joint.

![The nut-mate tab in OrcaSlicer with an M10 screw, its nut and washer](images/01-cover.jpg)

**[Get it on Orca Cloud](https://cloud.orcaslicer.com/p/37263e2ba81a)** · [Web version](https://vrillux.github.io/nut-mate/) · [What's new](../CHANGELOG.md)

## Install

You need OrcaSlicer 2.5.4 or later and an Orca Cloud account.

1. In OrcaSlicer, sign in to Orca Cloud and open **File > Plugins**.
2. Click **Browse plugins**, find nut-mate and subscribe.
3. Back in the list, tick **Activate**. If nut-mate is not there yet, click **Refresh**.

nut-mate then has its own tab in the main window.

## Make a part

Choose the part, pick the size and press **Add to plate**. You can also save the part as STL, 3MF or STEP.

![Choose the part, pick the size, add it to the plate](images/02-three-steps.jpg)

**Add to plate** puts the part in the open project on Windows, macOS and Linux. On macOS, OrcaSlicer asks for permission the first time: the plugin runs one command, which opens the part it just made. On Windows and Linux there is no request, because the plugin passes the file straight to the OrcaSlicer window you have open.

If that doesn't work on Windows or Linux, the plugin opens the folder with the STL, so you can drag it onto the plate.

A screw, nut and washer made together arrive as one object. Use *Split to objects* to separate them.

## Cut a model, screw it back together

Is a model too tall for your printer, or easier to print in two pieces? Load its STL in the **Joint** tab and nut-mate cuts it in two, with a threaded stud on the lower half and the matching hole in the upper one. An orange plane shows where the cut goes. You can move it yourself, or press one button to find the best screw and the best spot. Print the two halves and screw them together: they line up again, without glue.

![The Joint tab with a tower and the orange plane that shows the cut](images/11-screw-joint.jpg)

**Add to plate** puts both halves on the plate, already turned the right way. Print with at least 4 walls; the thread needs no supports.

![The same tower split in two, with the threaded stud between the halves](images/12-two-halves.jpg)

The cut is flat and horizontal. To cut in another direction, turn the model first and save it again as STL. The model stays on your computer.

## Foldable screws

A normal printed screw tends to snap between two layers. A foldable screw prints lying flat, so the layers run along it. The two halves come out as one piece, joined only by the first layer: fold it shut and the nut holds it closed, with no glue and no supports.

![A foldable screw as printed, half folded, and closed with its nut](images/03-foldable-screws.jpg)

If the slicer puts the seam in the gap between the two heads, block it there with seam painting, so the halves don't stick together.

You can also print the two halves separately and glue them. From about M6 up they have holes for short pieces of 1.75 mm filament that keep them aligned. The tab tells you how many you need and how long.

## Bearings

They print already assembled and without supports. When the print is done, turn the inner ring gently until it comes free.

![Classic bearing, roller bearing and plain bushing](images/04-bearings.jpg)

Sizes go from 623 to 6806, or you can type your own. With a 0.4 mm nozzle the roller type starts at 625, and larger nozzles need larger bearings. Print them with 0.12 mm layers. They are for slow rotation and light loads, not for motors.

Don't use *Split to objects* on a roller bearing, or its rollers will be separated from the rings.

## Heads and drives

Hex, cylinder, button and countersunk heads, plus set screws and threaded rods. The drive can be a hex socket, Torx, Robertson (square), Phillips or slot, sized for real tools. The bottom of the socket is a cone, so it prints head down without supports.

![Six screw shapes with the five drives](images/05-heads-and-drives.jpg)

## Threads

ISO metric from M2 to M30, UNC and UNF from #4 to 1 inch, trapezoidal from TR8 to TR40. They can be left-handed, multi-start or fully threaded.

![Metric, inch and trapezoidal threads](images/06-threads.jpg)

## Clearance for your nozzle

nut-mate reads the nozzle from your printer preset and starts from the matching profile: 0.2, 0.4, 0.6 or 0.8 mm. There is one for resin too. You get a warning when the pitch is too fine, the thread barely engages or the rollers are too thin.

![Print profiles with their clearances, and a warning about a thread that is too fine](images/07-nozzle-profiles.jpg)

These are starting values, because printers and materials differ. To find yours, print [testbenchmark.3mf](../testbenchmark.3mf): bearings, screws and nuts at three clearances each.

## Standard and Advanced

Standard mode shows the essentials. Advanced lets you type over every dimension, and the menu switches to "Custom" by itself. The small "i" next to each setting explains it.

![Advanced mode with the explanation of a setting open](images/08-standard-and-advanced.jpg)

The tab starts in English. You can switch to Italian, French, Spanish or German from the menu at the top.

## Share a part with a code

Every configuration has a code. Send it to someone, they paste it and get the same part. The codes work in the web version too, and [each tag is explained here](../README.md#the-seed).

![A screw and the code that describes it](images/09-share-code.jpg)

## Good to know

- The plugin does not use the network. It remembers only the language, the mode and the file format.
- With a 0.4 mm nozzle I have printed M4 to M8 and TR8 screws, foldable M8 screws, M8, M10 and M12 joints, and the 608 and 6803 bearings. The other sizes and nozzles, and the Robertson drive, are calculated and checked by the tests, but not printed yet.
- Printed parts don't replace metal ones where there's a load or a safety risk.

If you print something, tell me your printer, your nozzle and which clearance fits best.

![Everything nut-mate does, in one page](images/10-everything-it-does.jpg)

## License

[MIT](../LICENSE). The files you generate are yours to use, sell and share.
