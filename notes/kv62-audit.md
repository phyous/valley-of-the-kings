# KV62 texture audit

## Burial chamber

Each of the four scenes has one upright photographic projection. All five painted textures, including the separate heading on the west wall, clamp at their edges. The photographed figures recur where the source shows them. For example, the twelve baboons occupy twelve different painted compartments. Their gestures, lettering, patches of missing paint and the small recess in the lowest row all match the photograph.

I compared the delivered base images with the original downloads, using the project crop rectangles, area resampling and a pixel correlation on grayscale values. These measurements check which part of each photograph appears on the wall. They measure neither historical accuracy nor colour fidelity. [The image credits](kv62.md#photographs-adaptations-and-licensing) link to the originals.

| Wall | Original | Correlation | Projection checks and corrections |
| --- | --- | --- | --- |
| North | Diego Delso DD 75 | 0.99654 | Follow the photographed lid more closely at the foot of the wall. The adjustment tapers out below the upper two thirds of the painting. |
| West | Diego Delso DD 76 | 0.99636 | The first 6–13 pixels overlap the lower margin of the heading. Trim that sliver along the curve of the single dark divider. |
| East | Diego Delso DD 77 | 0.99667 | Omit the visitor rail entering the lower right corner. Keep the full inscription and procession. |
| South | Sat Ra, modern replica | 0.99442 | The projection ends beside Anubis. Exclude a stray black fringe from the preceding figure in the replica. A narrow local exposure correction reduces the photographed panel joint running past the arm and toe. A faint trace may remain. |

The red west heading comes from the upper strip of [Romagy’s composite](https://commons.wikimedia.org/wiki/File:Inside_the_tomb_of_Tutankhamun_%28skewed%29.jpg). The overall view verifies the sequence from the blue band through the red signs and divider to the boat and the five figures. The photographs differ in exposure and resolution. The wall margins retain the limits of their source photographs. There is no digital completion of missing feet, figures or signs.

## Masonry and furnishings

The floor, limestone and surface grain are reusable mineral samples. Formerly each wall, doorway return and tread restarted at the same point in the sample every 2.81 m. The coordinates now continue across adjoining faces in room space with a different scale for each material. A gentle variation in those coordinates breaks the regular spacing of the larger cracks. Ceiling wear and the change in grain near the south wall fade gradually. This is an interpretation of the rock surface. Individual fissures have no surveyed positions.

The blue and gold panel from Je-str’s reconstruction photograph is confined to the outer burial shrine. The smaller carrying shrine under Anubis now has a separate, simplified relief in gold. The two rows of alternating djed pillars and tyet knots follow [Carter’s record of object 261](https://www.griffith.ox.ac.uk/gri/carter/261-c261-4.html) and [an exhibition reconstruction](https://commons.wikimedia.org/wiki/File:Toutankamon-expo_62_anubis.JPG). The model leaves the inscription bands plain. The stone sarcophagus retains its schematic winged guardians on paired faces. These reliefs are illustrative and provide no readings.

## Verification

- In Chromium and WebKit, compared 16 fixed views across the two eras, including the west join, both shrines, doorways, stairs, ceiling and floor.
- All 105 inscription targets resolved to their own records when ray tested from the chamber side. The story text, routes and source plates are unchanged.
- Checked every indexed triangle in the five painted projections and the stone and floor batches. All shared triangle edges within each continuous surface retain their UV orientation.
- All 36 opaque mesh position hashes match the previous room. Both engines reported the complete set of light maps in each era, 20 of 20 today and 19 of 19 with furnishings.
