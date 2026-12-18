# Critic reviews

There were four rounds. In each one, a fresh critic subagent looked only at the 3 pose renders and the fly-through strip, and one pass of fixes followed. Rounds 1 to 3 were drafts at 1280x720. Round 4 was the final round at 2560x1440.

## Round 4 (final), as written by the critic

### Major

1. The info panel clips its spec rows on the right ("more than 2,00", "Coastal Commission, 2008 (building size as pr"). Each value is right-aligned on one line, and its label and source sit on the next.
2. The key's squares wrap away from their labels ("▪ simulated ▪ documented ▪ measured ▪ / limit ⬚ assumed").
3. The opening view shows the edge of the world: the ocean plane stops on a hard diagonal with a black wedge behind it.
4. In the sunset view the sky is warm, but the water and land are lit flat blue-grey. There is no sun glitter, and the horizon shows a dark slab edge on the right.
5. The large grey intake and pump blocks in the sunset foreground look like placeholders, and the ground below them is a blurry smear of the aerial.

### Minor

- In image 1, the tags for Discharge pond, Intake pumps and Intake screens sit almost touching.
- In image 1, the switchyard shows scattered white ticks.
- Seawater and drinking water are too close in blue.
- In image 2, the window strips on the cut walls read as caution tape.
- In image 2, the selection ring and a lime grid could be mistaken for flows.
- In image 3, a tree stands in front of the screens.
- In image 3, the debris barrier looks like a staircase.
- The 17.6 s tour stop is mostly empty water.
- The end frame shows the plant as a thin strip, and one tag sits near the lower-right corner.
- The legend sits only 15 px from the right edge.

### Strengths

- The night, desaturated look works: the colored flow lines with moving arrowheads carry the picture.
- The reverse osmosis cutaway shows the membrane racks well.
- The UI style is consistent and restrained.
- The tour stops at 8, 10.8 and 13.2 s are well framed.

**Verdict:** major issues remained.

## Fix pass after round 4 (checked in the re-rendered screenshots/)

- **Fixed: info panel.** Each spec row puts its label and value on one line, with the source on its own wrapping line below. The key keeps each square with its label.
- **Fixed: edge of the world.** The Pacific continues west of the map to the horizon. The ground beyond the map is now dark land at beach level instead of a black table, and night fog is a little denser.
- **Fixed: sunset view.** The sunset shot now faces the low sun. The water shows a sun-glitter path, and the sun disc is smaller.
- **Fixed: debris barrier.** It is now one continuous floating boom.
- **Fixed: drinking water color.** Drinking water is now aqua (#8ff0e0), apart from the seawater blue.
- **Fixed: tags in the corners.** Tags keep out of the upper-right and lower-right corners.
- **Fixed: tour framing.** The outfall stop is closer, and the end stop is higher, framing the intake and the plant across the lagoon.
- **Left as is:** the grey intake and pump blocks, which are still plain; the tree in front of the screens; the switchyard ticks; the window strips; and the 18 px legend margin, which is outside the upper-right zone kept for the site's widgets.
