# Figure studio

Run `npm run dev` and open [people.html](../people.html) on the server. With the default production base, the path is `/aarhus-core/people.html`. The studio is a separate page for inspecting and adjusting individual figures.

## In the game

Press **G** and choose **Characters**. **Procedural** uses the studio's Light meshes and is the default. **Original** uses the eight instanced characters. The browser remembers the choice independently of picture quality. The original cast is never used as a stand-in: the worker starts with the page and keeps a stock of finished people, and anyone still missing fades in.

[Population](../src/people-lab/population.js) assigns an identity when a person comes into view. The [worker](../src/people-lab/population-work.js) builds the two rigs once, then generates meshes for the nearest requests first. A person's seed survives a turn of the camera, eviction of a mesh, and switching modes during a session. A new spawn in a recycled simulation slot gets a fresh identity. The [generator](../src/people-lab/individual.js) varies face, hair, build and clothes independently of the traffic simulation. Different people can wear the same style.

Walkers, cyclists, café guests, couriers and visitors in accessible interiors use this system. Beyond about 27 m, a simplified index uses the same skinned vertices with a single material. The cache keeps roughly 120–144 meshes and allows extra space when more are visible. Switching back terminates the worker and releases generated meshes. Windows reuse a sheet of 19 animated figures, with per-window variations in size and colour. Vehicle occupants and stadium crowds use their own lightweight renderers.

## Population generator goals and review

The local [review gallery](../data/references/figure-studio/population/index.html) contains the comparison sheets and timing data. Serve it from the project root using Vite or open the HTML file directly. This folder is ignored by Git and excluded from production.

1. **Start with two complete figures.** Give women an independently modelled female head and full-body base, and men a male head and full-body base. Select the base before applying any random variation or fitting clothes. A head swap or changes to the male body's sliders alone do not meet this goal. Compare the four existing female Rocketbox models before choosing a base. Share animation code where compatible.
2. **Verify anatomy and garment fit first.** Compare both bases at neutral settings in the same plain fitted outfit from the front, side and back. Check the neck, shoulders, rib cage, chest, waist, pelvis, limbs, hands and feet. Vary stature and build independently on each base. Fit garments to each body and check joint placement, foot contact and clipping through every existing animation.
3. **Build distinct identities.** Make at least 12 facial starting points per base. Vary related features together and preserve identity as each face ages from 18 to 88. Give the generator at least 25 hairstyles, with 15 designed for women and 10 for men. Keep manual choices available.
4. **Reflect everyday Aarhus.** Use local street photography as visual reference for seasonal outfits, hairstyles, accessories and posture. Coordinate the wardrobe for each person. Keep documented population weights separate from artistic choices.
5. **Judge uncurated results.** Inspect at least 100 random characters. Reuse fixed seeds for before-and-after comparisons and verify with fresh seeds. Publish four review sheets of 24 each showing women, men, mixed full-body figures and people in an Aarhus street scene. Show the weakest results and compare with the ImageGen references at matched sizes.
6. **Keep the generator lightweight.** Preserve three detail levels, all existing animations and at most three body material draws per character. Keep additional compressed assets under 2 MB. Measure both studio and crowded street frame times against the current version.

## Faces and hair, round 6

The [local gallery](../data/references/figure-studio/population/pose-audit/round-6/index.html) opens with the two men from the station report. It also compares 15 saved Light models with their earlier renders and ImageGen references. Use the arrow keys to change person and **Face**, **Pose** or **Both** to change the crop. The gallery, motion clips and [measurements](../data/references/figure-studio/population/pose-audit/round-6/README.md) stay under the ignored `data/references/` directory.

To compare the game with the studio, choose **Procedural** in the game and **Light** in the studio. Reload the game after editing `src/people-lab/`. During development Vite automatically refreshes only the studio page for those files. In the console of that page, `(await import('./src/people-lab/individual.js')).individual(35)` returns the settings of the bald walker. Try 18 for the smiling man. Spawn IDs identify a design within this version. The next time you visit a street, a different cast can be there.

- [identity.js](../src/people-lab/identity.js) varies the bridge, nose tip, brow, lip corners and jaw together. On the male base, check the distance between the eyes relative to the width of the temples, the curve below the cheekbone and the chin when smiling. [retarget.js](../src/people-lab/retarget.js) also changes how the mouth and eyelids move. Inspect an animated expression as well as the resting shape.
- [blink.js](../src/people-lab/blink.js) shifts both irises together and adjusts lid travel by base and eye opening. Nearby figures glance independently within 9 m. The studio ties the glance to the timeline for clips longer than two seconds. Under **Hair & glasses**, male faces with the Fair, Soft or Defined complexion can be clean shaven or wear stubble, a moustache or a short beard. The Bearded complexion has its own beard.
- [flowing.js](../src/people-lab/flowing.js) builds the long sections and the locks in front of the shoulders. [short.js](../src/people-lab/short.js) models the shorter cuts. For combed surfaces, UV rows starting at 2 signal that the colour attribute carries the direction of the lock scaled by its shade. The vertex shader transforms that direction with the head. [individual.js](../src/people-lab/individual.js) uses the hair dye when building distant colours. Keep the two paths in sync.
- Keep the three material groups. The procedural comb texture also carries beard detail in part of its blue channel. Check grey and dark crops from above, the parting in direct light, long hair in motion and the change to the distant mesh at 24–27 m.

In the desktop station test with 24 extra characters, median frame time stayed at 29.9 ms across 240 paired frames. Median generation time including the distant mesh increased from 2.59 to 2.92 ms in a separate Node benchmark. A sweep of 2,200 combinations reached 8,490 triangles in Light and 14,880 in Standard. The projected profile of the bald head still has visible facets, some short hair forms repeated bands, and open mouths remain simpler than the references.

## Hair and facial anatomy, round 5

The local [comparison gallery](../data/references/figure-studio/population/pose-audit/round-5/index.html) pairs the same ten poses with round 4 and the ImageGen targets. Open a portrait to switch versions with the arrow keys. The [measurements](../data/references/figure-studio/population/pose-audit/round-5/README.md) include 100 further identities (87000–87099), a street test and the limits of these checks. Review files are ignored by Git and stay outside the game.

- [identity.js](../src/people-lab/identity.js) sculpts each base in bind space. The eyes and lids share the socket displacement. [mesh.js](../src/people-lab/mesh.js) takes the inner mouth boundary from the current topology and duplicates its weights into a recessed lining. Keep both lip edges together when changing subdivision. Check an open mouth from the side, a smile and a blink.
- [short.js](../src/people-lab/short.js) and [layered.js](../src/people-lab/layered.js) use curves in head space. Inspect the part, temple and nape from both sides. A full portrait may use a different construction from the Light mesh shown on the street. In [hair-motion.js](../src/people-lab/hair-motion.js) only loose hair moves behind the earpiece during a call. Restore the original vertices when the call ends, including falls and changes of pose.
- [fibres.js](../src/people-lab/fibres.js) makes a shared 256 × 128 RGBA texture. The channels describe strands, clumps, tip lengths and coverage. The head material uses the horizontal UV offset to select lashes (6), mouth (10), main hair surface (11), loose locks (12–31) and fine strands (32 and up). Keep [individual.js](../src/people-lab/individual.js) in sync so distant geometry retains the surface without the extra details.
- [light-template.js](../src/people-lab/light-template.js) reclaims 330 triangles once on the street version of the female base. It checks UV orientation, skin weights and local surface error. Leave the wrist seams and facial features intact. Test the combination of page cut or pixie, glasses, blouse and jeans when changing the budget.

In four alternating runs of 80 frame pairs at Banegårdspladsen, median frame time moved from 26.1 to 26.2 ms, with 27.2 ms at the 95th percentile in both versions. These are desktop measurements at 1360 × 820 with 24 staged characters and six moving hairstyles. The three optional chunks grew by 12,859 bytes gzipped. No new asset files are required.

## Women's pose and clothing review

Open the local [ten matched comparisons](../data/references/figure-studio/population/pose-audit/round-4/index.html) and [technical report](../data/references/figure-studio/population/pose-audit/round-4/README.md) with the reference folder present. The images and motion study are for evaluation only.

- [balance.js](../src/people-lab/balance.js) adjusts planted poses and hand targets during rig preparation in [retarget.js](../src/people-lab/retarget.js). Inspect hip shift, head tilt and elbow bends through the loop. Preserve the walking and cycling targets.
- [clearance.js](../src/people-lab/clearance.js) applies the small adjustments that depend on the actual character after sampling. Keep the studio and population paths aligned. The worker sends joint indices and bind points once per rig.
- To check garment fit, compare a jacket and camisole in profile, then a short dress and midi while walking, sitting and riding. Keep the exposed wrist rings aligned with the hand positions and bone weights. Look for an elbow or hand cutting into the silhouette in both directions of arm swing.
- [layered.js](../src/people-lab/layered.js) shapes the hair silhouette. Check the crown, parting and ends in a turn before tuning the directional highlights in [complexion.js](../src/people-lab/complexion.js).

## Comparing figures

- **Compare** plays the same frame on both figures under the same lighting. The left side starts with the Studio preset. **Pin current figure as reference** keeps the current design on the left as you edit or randomize the right side. **Restore Studio preset** releases it.
- **Split** puts the two halves in one camera view. Use **Portrait**, **Profile** or **Full body** to reset the camera. Drag to orbit and scroll to zoom. **Rig** shows the main movement joints. **Wireframe** shows the triangles.
- Use the timeline to pause at a precise point. The movement list includes the walk, riding, umbrella, standing, conversation, phone, music, four seated gestures and the original bind pose. Space toggles playback when the page has focus.
- Double-click a shape slider to restore its neutral value. **Stature** scales the figure and its props relative to the selected base. **Silhouette** shifts the proportions of the jaw, shoulders, chest and hips. **Build**, **Chest**, **Waist** and **Shoulders** change the cut of the geometry. **Clothing ease** controls how loosely the garments fit. **Light** saves triangles by sampling fewer rings and omitting small trim.
- **Female** and **Male** select the entire rig, head, body measurements and a compatible complexion. Both offer 12 options under **Face → Starting face**. The selector applies a set of editable sliders. Changing age preserves those settings. **Age** runs from 18 to 88. To compare ages, pin one figure, select **Portrait**, pause the motion and move the age slider.
- **Face** controls complexion, skin tone, face width and length, cheeks, jaw, chin, brow, eyes, nose and lips. **Hair & glasses** offers all 25 hairstyles, hair and eye colour, a knit cap and three frame shapes. The cap tucks the hair away. **Outfit** includes four dresses, short and sleeveless tops, a blouse, knits and a jacket. Pair separates with jeans, trousers or shorts. Summer clothes have a choice of plain fabric, stripes, dots, daisies or a brush print.
- **Randomize** varies age, gender, face, build and clothes together. While standing, it cycles randomly through four poses. Pin a figure or select an action such as walking to hold the motion fixed.
- **Export JSON** stores the base rig, parameters and selected motion. Legacy files with a female selection now use the female rig. Their proportions may change. **Open JSON** and **Copy link** restore those settings. Pins, camera and timeline position are local to the session. **Save image** exports the current view without the controls.

## Posture and expression review

The local [first round](../data/references/figure-studio/population/pose-audit/round-1/index.html) compares five women and five men with their [original poses](../data/references/figure-studio/population/pose-audit/index.html) and two new ImageGen sheets. All ten identities, outfits, clips and phases match. The [video](../data/references/figure-studio/population/pose-audit/round-1/talk.mp4) isolates the high-collar case. At 86% of the talk clip the head now tilts 11° left instead of 29°. W2’s sideways tilt went from 23° to 6° in the sad clip. Both angles are measured in a front projection. ImageGen changed some gestures and hairstyles, so the photographic studies are for visual review only.

[retarget.js](../src/people-lab/retarget.js) adjusts the shared animation samples once per procedural base. It limits head roll and pitch, redistributes the bend across the neck and spine, relaxes the arms and reduces forearm twist while preserving the wrist location. The jaw, mouth corners, cheeks, brows and lids use the existing facial joints. Speech follows the clip rhythm without synchronizing to audio. [blink.js](../src/people-lab/blink.js) staggers blinking by identity within 9 m. The studio uses the timeline for longer clips. Original mode retains its own animation path.

The first round also varies facial contours, changes the neck transition and redistributes sleeve rings and weights around the elbow. An eight-triangle mouth lining shares the face material. The largest of 600 sampled Light figures used 8,458 triangles. Two alternating street render tests with 24 figures and six moving hairstyles at Banegårdspladsen took 31.5 / 31.6 ms and 32.7 / 32.8 ms median before / after at 1360 × 820. Their 95th percentiles were 37.6 / 37.6 ms and 40.6 / 43.1 ms. Both versions used 72 body draws. The tests included pixel readback and excluded traffic simulation.

Remaining issues include stiff fingers, the seam above open necklines, similar hairlines on W3 and W4, and sharp elbows at some angles. Test these in profile and during motion as well as in stills.

## Fabric and age lines

The local [second round](../data/references/figure-studio/population/pose-audit/round-2/index.html) opens on M4, the white T-shirt and jeans. The ten Light figures reuse the first round’s identities, animation times and views. The two new ImageGen sheets are visual references only. The gallery and its measurements stay under the ignored `data/references/` tree.

The shared 256 × 512 textile map places compression folds near the hem, knees and ankles. The shader varies the fold placement separately from the print, adds seam and lace detail, and perturbs the lit surface. Creases move with the mesh but do not change shape in response to pressure. The shared 256 × 256 skin and hair map combines fine pores and irregular creases in its red channel. Facial proportions and age vary their placement and contrast.

Two alternating trials at Banegårdspladsen with 24 extra animated figures at 1360 × 820 gave median frame times of 46.2 versus 45.6 ms and 48.5 versus 47.7 ms. The 95th percentiles were 61.2 versus 57.5 ms and 57.2 versus 57.5 ms. Both versions used 72 character draws and 183,128 character triangles. These comparisons include pixel readback, fixed traffic and six active hair simulations.

## Women in procedural mode

The local [third round](../data/references/figure-studio/population/pose-audit/round-3/index.html) compares the same five women with round 2 and its ImageGen study. The [portrait sheet](../data/references/figure-studio/population/pose-audit/round-3/womenCompare.jpg) shows all five together. The game uses the revised Light figures. The comparison images stay local.

The female face now varies the cheeks, jaw, nose, eyelids and lips. Tied hairstyles sweep back from a softer hairline. Loose hairstyles use locks around the face. The lightweight dresses retain a waist ring so the skirt can attach to the bodice. Check open necklines for a remaining seam and the skirt for stiffness in motion.

Two alternating tests at Banegårdspladsen with 24 women and six moving hairstyles at 1360 × 820 measured median frame times of 29.6 / 29.3 ms and 29.2 / 29.3 ms before / after. Traffic was paused and each frame included pixel readback. The figures used 72 body draws in both versions and 184,534 / 185,638 triangles.

## Hair and clothing review

The local [comparison gallery](../data/references/figure-studio/population/hair-review/index.html) opens on the cyclist in the green beanie. Use **Before** and **Current** to compare the same poses. The gallery also includes the grey pixie, seeds 22 and 94, all 25 cuts, four sets of 24 people and a fresh sample of 24 (seed 781355). The [motion clip](../data/references/figure-studio/population/hair-review/locks.mp4) shows the same three heads with motion off above and on below. The staged street lineup has extra fill light. **Live game** uses the actual street lighting and population. These files stay in the ignored reference folder.

The shirt pattern uses the height of each cloth vertex with both arms lowered. The worker keeps a row of the transform for each bone after handing the animation frames to the renderer. The stripe then moves with the cloth using the same UV channel.

### Hair shape and motion

- [hair.js](../src/people-lab/hair.js) fits the short cuts, including the fade, quiff and pixie, to a lower crown with overlapping tapered sections. Highlights follow the locks. The fitted base provides coverage so detail can go into the silhouette, following the layering principle in [Epic’s hair card guide](https://dev.epicgames.com/documentation/metahuman/hair-card-generator-in-dataflow-in-unreal-engine). The knit cap uses its own fit. On the female base, [mesh.js](../src/people-lab/mesh.js) flattens the former ponytail socket under the deeper cuff.
- [hair-motion.js](../src/people-lab/hair-motion.js) pins the roots and moves three points along each guide. Ponytails and plaits use a single chain. Bobs and longer hair share five linked guides across the shell and loose locks. Damping, a return to the fitted shape, limits on extension and sideways deflection, a head sphere and a shoulder capsule keep the movement small. The collision shapes approximate the body. A blunt bob edge and occasional contact with raised collars are still visible.
- The [VRM spring bone specification](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md) and [Three-VRM’s scale notes](https://github.com/pixiv/three-vrm/blob/dev/guides/spring-bones-on-scaled-models.md) cover joint constraints and scale. [Wu and Yuksel](https://cemyuksel.com/research/hairmeshsim/) describe volume preservation in sheet-based hair. Here the guides share offsets across adjacent locks without a volumetric solver.
- [population.js](../src/people-lab/population.js) caps motion at six nearby people. Movement fades from 7 to 8 m. A mesh keeps its own state independently of the shared poses. Switching scale, teleporting or a long pause resets the motion. Leaving the pool restores the fitted vertices. Only the affected position ranges need an upload. The studio uses the animation timeline so pausing also freezes the hair.

### Hair performance

Local Chrome measurements at Banegårdspladsen with the same 24 Light figures (seed 40537), fixed camera at 1360 × 820, ordinary traffic paused, post-processing and pixel readback included. Each run alternated the three versions for 96 measured frames each after warm-up. Times are median / 95th percentile in milliseconds. All six motion slots were occupied in the last column.

| Run | Previous hair | New shape only | New shape and motion |
| --- | ---: | ---: | ---: |
| 1 | 29.6 / 34.9 | 30.0 / 41.3 | 30.0 / 39.5 |
| 2 | 54.3 / 62.5 | 53.6 / 63.3 | 55.2 / 65.5 |
| 3 | 32.7 / 38.4 | 32.5 / 38.2 | 32.7 / 38.7 |

Run-to-run variation exceeded the median differences within each run. A separate 1,000-step CPU check averaged 0.038 ms per update for six hairstyles, excluding rendering and uploads. The figures used 72 body draws in all versions and went from 182,476 to 183,320 triangles combined. The third run recorded 1,978–1,979 total draws for each version. The near mesh keeps three draws and the distant mesh one. Of 600 generated Light figures (IDs 1–600), the largest used 8,450 triangles, below the 8,500 limit. No extra texture files or physics library are needed.

In the 1065 × 737 studio, 72 Light builds across 12 cuts went from 2.0 / 5.6 ms to 2.1 / 7.6 ms. Rendering a single walking figure with long hair over 100 frames went from 0.6 / 2.9 ms to 0.6 / 2.1 ms. The earlier two-base benchmark below measures a separate change.

## Sampling adults

[variations.js](../src/people-lab/variations.js) samples age and sex jointly from [Statistics Denmark, FOLK1A](https://www.statbank.dk/FOLK1A), all Denmark, first quarter of 2025, ages 18 through 88. Ages are uniform within each band. The weights live in the code and require no network request. This models the Danish adult population within those limits. A street at a particular time of day may have a different mix.

The height settings use the Danish 1997 birth cohort means reported by [SDU](https://www.sdu.dk/da/delt/sif/ugens_tal/35_2016) as approximate targets across ages. The chosen spread is 6.8 cm. Stature scales the entire model, with 100% approximately 178 cm for the female base and 191 cm for the male base. Hair and posture affect its visible height. Colours, hairstyles, clothes, body shapes and pose frequencies are artistic choices. Pose selection is independent of age, gender and appearance.

The generator picks one of seven builds per base, varies its measurements, then combines a starting face with small individual offsets. [cuts.js](../src/people-lab/cuts.js) lists the 15 female and 10 male styles used for random generation. All remain selectable on either figure. A wardrobe palette coordinates the top, trousers and shoes. Pass `warm`, `mild` or `cool` as the second argument to `randomFigure(rng, season)` for a group dressed for one season. The studio samples all three by default.

The visual references for summer silhouettes, loose hair and ponytails were [Aarhus in summer by Robin Skjoldborg](https://www.visitaarhus.de/sites/visitaarhus.com/files/2020-06/shopping-i-aarhus-foto-robin-skjoldborg-u200.jpg) and the supplied outfit references. [Vestergade in winter](https://files.guidedanmark.org/files/484/359167_Juleshopping-i-Vestergade-i-Aarhus_SNE.jpg) and [Strøget by Photopop](https://www.visitaarhus.de/sites/visitaarhus.com/files/2019-07/Shopping-p%C3%A5-str%C3%B8get-i-Aarhus_Photopop_Sne-u200.jpg) informed the layers, knit hats and walking poses. These are styling references only. The generator does not sample photo pixels.

## Review results

The gallery compares all four female candidates and the male base, then shows both fitted in the same T-shirt and jeans. The stature and build sheet varies one parameter at a time. Both motion sheets cover 23 selections including the bind pose. Tests sample each ground-based motion at 20 phases on two builds per base. For cycling, inspect hand and foot placement on the handlebars and pedals instead. The skirt hem tucks up around the sides during cycling. It can still crease sharply at the raised knee.

The four 24-person sheets use seeds 2186 (female), 421 (male), 99136 (mixed) and 40537 (street). Additional checks use 23481 for an earlier population comparison and 811731 for summer outfits. Samples are in generation order, with only the requested gender filter where applicable. A changed sampler consumes random values differently, so matching seeds compare batches. The neutral and portrait presets are the direct comparisons of individual characters. The largest remaining differences from ImageGen are the stiff hair outlines, repeated expressions and simpler folds in the clothing.

| Local headless Chrome render test | Previous median | Two bases median |
| --- | ---: | ---: |
| Studio, full body, 1065 × 737 | 0.5 ms | 0.5 ms |
| Studio, Full portrait comparison, 1704 × 1179 | 2.5 ms | 2.4 ms |
| Banegårdspladsen, 24 additional Light figures, 1360 × 820 | 29.2 ms | 29.2 ms |

Studio timings use two runs of 50 frames per case after warm-up. The street test alternated between the previous generator, this generator and the scene alone for 168 measured frames each. It used the game's post-processing and a fixed camera, with ordinary traffic paused and all 24 test skeletons animated. The scene alone took 27.6 ms median. The 95th percentile with 24 figures went from 32.3 to 33.5 ms. These measurements include a pixel readback and exclude loading and game simulation. The street figures are staged for review only.

At the time of the two-base benchmark, the production studio including both rigs, motion clips, four available face maps, and gzipped HTML, CSS and JavaScript totalled 1,991,140 bytes, up 738,044 bytes. This counts optional maps even when they load later. The models and clips already belong to the game. The original character setting skips the optional population module and worker. Review sheets stay out of both builds.

## Geometry and animation

The generator is a hybrid. [top.js](../src/people-lab/top.js) and [trousers.js](../src/people-lab/trousers.js) generate the clothed body, sleeves, trousers and shoes in the rig's centimetre bind space. Rings around the shoulder openings connect to the sleeves and share vertices. Both position and skin weights are smoothed over that seam. [fabric.js](../src/people-lab/fabric.js) builds a shared 256 × 512 shading sheet with creases, ribbing and weave. [glasses.js](../src/people-lab/glasses.js) builds the frames around the eyes.

The studio loads two [Microsoft Rocketbox](../public/people/LICENSE.md) bases, `Female_Adult_01` and `Male_Adult_16`. Female 01 has a detachable ponytail and is smaller than 03. The hair on 08 and 12 was harder to separate from their heads. [mesh.js](../src/people-lab/mesh.js) closes the ponytail socket, retaining each figure’s head, neck and hands. The torso, pelvis and limbs are generated around each skeleton’s own joints with separate fitting measurements. The original clothed body is omitted from the rendered mesh. [variations.js](../src/people-lab/variations.js) lists the four compatible head textures. They load on demand and share the same eye and ear layout. Each rig has its own walk and sitting clip. Both use the same pose library.

[identity.js](../src/people-lab/identity.js) reshapes the face and sets proportions for the body, glasses and hair. Age is an artistic control for facial contours, folds and greying. [hair.js](../src/people-lab/hair.js) builds the longer cuts in the head material, using a shaped base with additional guided locks for women's Light cuts. [complexion.js](../src/people-lab/complexion.js) generates one shared 256 × 256 detail texture for wrinkles and hair. Each figure has independent colour and age controls. The same shader adds the iris, catchlights and skin detail. The combed hairstyles interpolate curves from the parting to the ends, with the longer locks weighted to the neck. Light uses a continuous fitted surface for short cuts and curls. The higher tiers can add overlapping curl loops.

**Full** enables the extra detail in **Portrait**. [subdivision.js](../src/people-lab/subdivision.js) caches one subdivision of the base head, preserving the lip crease and UV seams. The mesh adds tapered lashes and extra locks. [skin.js](../src/people-lab/skin.js) generates one shared 512 × 512 map of pores, freckles, brow hairs and stubble on first use. **Gaze** shifts the irises. Fine strands use multisample coverage and up to 1.6× supersampling on a 1× display, limited to 2.35 million pixels for the extra sampling. The reference images stay outside the build.

**Standard** uses the full-body geometry at both distances. **Light** also reduces garment and hair geometry. To request a close portrait from code, pass `true` as the fourth argument of `generate` and the second argument of the face and wardrobe update functions. The options `standard` and `light` disable the extra geometry. The studio applies the same detail choice to the shaders. Compare Linen, Coast and Harbour in the relaxed pose, then orbit to check the hairline and switch to walking to check deformation.

The fabric shader samples the weave in the unposed figure’s coordinates. Stripes and the two-colour brush pattern are evaluated procedurally. The jacket zipper, teeth and collar use the clothing material. The figure still uses three material groups, including the face and hands.

[stance.js](../src/people-lab/stance.js) poses the joints directly for Relaxed, Hands on hips, Weight on left and Weight on right. The arms adapt to the selected build and the feet stay planted during the breathing cycle. To inspect the reference poses, pair those motions with Linen, Coast, Harbour walk and Garden respectively. Skirts share the bodice waist and follow the thighs. Call `seatSkirt(mesh.geometry, seated, riding)` from [top.js](../src/people-lab/top.js) when switching to or from seated and cycling motions. Set both flags for cycling. The function also adjusts the backs of trousers and shirt hems.

The trousers share vertices along the crotch and centre of the seat. Weights at the join follow the pelvis and both thighs. The waistband follows the top’s hem position. The cap and frames use the head joint, with the rims fitted at the bridge of the nose. Frames have no refractive lenses. Extreme shapes may cause clipping during gestures. Cloth folds are static and there is no cloth simulation.

[rig.js](../src/people-lab/rig.js) uses the same `sampleRig` in [people.js](../src/people.js) as the game, including Mixamo gestures and cycling IK. The viewer saves one transform per bone per sample, about 1.62 MiB per rig. Variants on the same base share this animation table. The height of the animated soles is calculated once at load time using a reference pair of generated shoes. Original mode bakes vertices to instance crowds. Procedural mode shares sampled bone transforms between figures. The separate street benchmark above measures the cost of adding generated meshes to an existing scene.

To use the generator from another Vite module, prepare the rig and template once and rebuild only the modified mesh.

```js
import * as THREE from 'three';
import { loadRig, animate } from './people-lab/rig.js';
import { template } from './people-lab/mesh.js';
import { defaults, generate, materials } from './people-lab/person.js';
import { complexion } from './people-lab/complexion.js';

const options = { ...defaults, gender: 'female', age: 48, finish: 'flax', hairstyle: 'bob',
  style: 'sweater', top: '#3b5944', glasses: true, height: .94 };
const rig = await loadRig(options.finish, options.gender);
const source = template(rig);
const { skeleton, pose } = animate(rig);
const mats = materials(rig.maps, options);
const updateFace = complexion(mats[2]);
updateFace(options);
const mesh = new THREE.SkinnedMesh(generate(rig, source, options), mats);
mesh.bind(skeleton, new THREE.Matrix4());
mesh.bindMode = THREE.DetachedBindMode;
mesh.frustumCulled = false;
mesh.scale.setScalar(rig.unit * options.height);
pose('walk', 0.3, options); // call before rendering with the desired fraction of the loop
```

To compare both bases, use `const rigs = await loadBases()` from rig.js and select `rigs[options.gender]` before fitting. Build one template per rig. Later, use `await rig.finish(key)` as the face material’s map and set `options.finish` to the same key. Dispose of replaced geometries. Share textures and the rig, and create a separate animated skeleton for each simultaneous pose. [stage.js](../src/people-lab/stage.js) handles this in the studio. The panel reports mesh construction time after loading, plus triangle and material group counts for the person alone. Shadows, props and rig lines add draw calls.
