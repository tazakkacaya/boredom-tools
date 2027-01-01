# Design guide

Read this before changing the interface. "Owner" marks a decision by the owner. "Inferred" marks a reason read from the code. Rules under "Behaviour" and "Accessibility" are requirements, even where older code falls short. Values live in `style.css`; if a value here differs, check which one is out of date.

**Design read:** a private PDF, image and QR toolbox that looks like a small retro desktop. ENERGY 2 (lively character), RHYTHM 1 (every tool has the same layout), MOTION 1 (motion only as feedback).

## Direction (owner)
- It started from a retro, Slack-like desktop illustration, then moved toward a clean pixel-icon site by Susan Kare.
- The menu bar and tool windows are one family: same paper, ink, outline and pixel type.
- Tools open in draggable windows, and tools and extras sit as desktop icons: `boredom-pdf`, `boredom-qr`, `boredom-tank`, `colors`.
- Minimise leaves a small box at the bottom right, so the tool does not feel closed.
- Close starts fresh and warns first if files are loaded, so work is not lost by accident.
- Files are private documents: no uploads, no third-party requests, strict CSP. Fonts, icons and libraries ship with the site.

## Color
| Token or use | Value | Role |
| --- | --- | --- |
| `--desk` | `#aedaf3` | Default wallpaper, a light blue chosen by the owner. Visitors can change it. |
| `--paper` | `#fdfaf3` | Windows, menus, controls and icon fill. |
| `--ink` | `#2f2f2a` | Text, outlines, shadows, selected and solid states. |
| `--soft` | `#67635a` | Hints and secondary text, 5.7:1 on paper. |
| Swatches | `#aedaf3` `#5cd160` `#ffd042` `#ff9fc6` | Wallpaper presets, plus a free color picker. |

- Use one ink on paper and no accent color, so controls work on any wallpaper (inferred).
- Errors are paper text on an ink block, so they stand out without a new color (inferred).
- Watermark, pen and QR colors belong to the user's file. Do not use them in the interface.
- The aquarium has two looks: pastel, which it starts with, and pure ink and paper, with shades made of dots. The pastels live in the `art-*.js` files and stay inside the tank and its pictures.
- The BOREDOMS logo is a black (`--ink`) block with white letters at the bottom left, so it contrasts with every wallpaper (owner). The favicon matches boredoms.id (owner).

## Type
- **DotGothic16** (`Pixel` in CSS): titles, menus, tabs, buttons, dropdowns and icon labels. It replaced a pixel font that was hard to read (owner).
- Pixel type uses weight 400 with a `.45px` text stroke, because the font has no bold (inferred). Sizes are 1rem for controls, 1.1rem for headings and 1.15rem for window titles.
- **Nunito**: reading text, hints, file names and inputs, 1rem at weight 700 and line height 1.4. It is easier to read in sentences.

## Shape and depth
- Outlines are `2px solid var(--ink)` on windows and controls, to match the pixel icons (inferred).
- Radii are small: 6px windows, 4px buttons, 3px inputs. Circles are for window buttons, radio buttons and small round controls.
- **A hard shadow marks something that can be pressed or moved, or a sheet lying on top (previews, menus, dialogs).** It has no blur: 3px for buttons, 4px for drop zones and minimised boxes, 5 to 8px for windows.
- A pressed button moves 3px into its shadow, and the shadow disappears. This shows the press without extra color.
- Dashed outlines mean disabled, empty, or a signature being placed. Do not show disabled state with opacity.

## Icons and wallpaper
- Icons are inline SVG symbols in `index.html`, drawn on a grid of whole units with `crispEdges`, so pixels stay sharp.
- Use two classes: `.pp` for paper fill and `.pi` for ink. Do not mix in icon fonts, emoji or smooth line icons.
- Desktop icon labels sit on paper so they stay readable on any wallpaper. An inverted label means minimised.
- The wallpaper is a 4px checker-like dither made from `--desk`: one quarter lighter, the rest slightly darker. It gives a flat color a pixel texture without an image file (inferred).
- The stronger ink dots (`--dots`) are for hover, drag-over, scrollbars and the dialog backdrop. Put paper behind any text on them.

## Motion
- Windows and minimised boxes pop in over 160ms in 4 steps, to suit the pixel look.
- A window shrinks into its minimised box, and grows back, over 260ms. This shows where the work went.
- Add no looping, decorative or scroll-triggered motion. The aquarium is the one exception, because moving fish are the point. It runs at 12 pictures a second, stops while closed, can be paused under More, and starts paused with reduced motion.
- With `prefers-reduced-motion: reduce`, both effects are off and scripted scrolling is instant. New motion must do the same.

## Layout
| Viewport | Layout |
| --- | --- |
| Over 62rem | Floating, draggable windows. The PDF window has a 17rem tool list; icons are on the right. |
| Over 62rem wide, up to 46rem high | Same, with tighter desktop icons and tool rows so all eight tools fit on a short laptop screen. |
| Up to 62rem | The page scrolls, icons form a row, tool windows stack at full width and do not drag. Tabs wrap and the footer sticks. The colors window still floats and drags. |
| Up to 30rem | One column. The app name and date leave the menu bar; footer actions wrap. |

Every tool has the same order: title, file or input, options, then a footer with status and actions. People learn it once.

## Behaviour
1. The main action button is solid ink when it can be pressed. Once a result is ready, Download becomes the only solid button. The next step is then clear.
2. Changing any input or setting clears the old result, so nobody downloads a file made with old settings.
3. Touch targets are at least 44x44px on touch screens. A small drawing may have a larger invisible hit area.
4. Dropdown lists are custom, so they match the rest of the interface (owner). Keep the real `<select>` as the value source and keep arrow, Home, End, Enter, Escape and letter keys working.
5. Escape closes the smallest open thing: a list or menu first, then the colors window. In QR it minimises, so typed text is never lost. In the aquarium it puts away what is held, closes the news list or the tray, then clears the selection, then closes the window, which loses nothing because the tank saves itself.
6. After a keyboard action, focus stays near the work: on Download when a result is ready, or on the next item after one is removed.

## Aquarium
- Freshwater only (owner), from guppies to oscars, with shrimp and snails. `fish-facts.js` holds every kind with its facts. Check a fact against a real source before changing it, and name the source in the comment.
- Files: `tank-rules.js` holds what exists, prices, levels, water, age and saving, and never touches the page. `tank-scene.js` draws and moves one tank. `aquarium.js` is the window. `art-*.js` compute every picture.
- It is for relaxing: hunger and neglect never kill, and removing or releasing something can be undone.
- Growing takes game time: animals 3 days, plants 5, moss 10. Age is real time (owner): a neon tetra lives 5 to 8 years. An animal that reaches old age dies quietly and stays in the book under Remembered. Playtest can skip a week or a year.
- Levels 1 to 30 (owner) open kinds, looks, tank sizes and places on the shelf. Level 2 needs 20 points and each level after it 10% more, so level 15 comes within the first week of two visits a day. Growing counts for at most 5 animals and 5 plants a day. Bubbles never buy points, and nothing takes points away.
- `tank-awards.js` holds the three small goals and the trophies: staged ones in five metals, and milestones that are won once (owner). Their counts only go up.
- A tank has a theme, floor, light and backdrop (`THEMES`, `FLOORS`, `LIGHTS`). Each is paid once. Matching helps a little, and not matching never costs anything.
- Depth comes from three things (owner), in color only except the ground itself. `GROUNDS` gives each tank a ground shape. The veil in `tank-scene.js` darkens or fades single dots, for shadows under everything, shaded pieces, corners and the front edge. Pieces at the back fade a little into the water. Use `foot()` and `deepAt()` for heights on the ground, never `SAND` alone.
- The lamp button works at any hour. Choosing a light switches the lamp on, so what is chosen is what is seen.
- Care for all does water, glass and trimming in one tap. The sponge ring shows how much it wipes.
- Messages and what is held have their own line right under the tank, so they never share a row with the buttons (owner).
- Fish have small habits (`deed` in `tank-scene.js`): sifting sand, grazing stones, sipping air, hovering and darting as a school. Pairs court in their own way before and while they breed (`courting`, `FORM`). Keep them close to real behaviour and name the source.
- Small fish swim in bursts and glides, and the nose points where they go (`gait`, `tilt`, `leaning` in `tank-scene.js`). A dart runs through the school as a wave, each fish with its own start, speed and angle (`dash`). Never move the tail more than 2 of its 8 pictures per step, or it seems to stand still (owner: darting fish looked like floating robots).
- Anything a fish eats, scrapes, digs or breathes is touched with its mouth (owner). Use `reach(x, y, angle)` in `tank-scene.js`, never `toward`: it measures the mouth from the picture, leans the fish nose up or nose down, and may bring the back above the normal swimming limit. Fins never stick out of the water.
- Amazon frogbit has roots up to about two thirds of the water deep, like a curtain (owner). They are cream to white with pale hairs, never green (owner). Every rosette has its own length, and they swing more the deeper they hang.
- Neon and cardinal tetras shine (owner): `shine` and `glow` in `tank-scene.js` color the stripe after light and shade. Blue to teal by day and turning with the angle, strongest with a soft light around it under the lamp, deep violet when asleep. This is real, with sources in the code. A few other kinds only get a small glint. Whatever is drawn in front of such a fish hides the shine and its soft light (owner: it went through).
- Kinds deal with each other (owner: they ignored each other). `meet` in `tank-scene.js` starts an encounter: greeting, swimming along, tag, snapping up what a digger stirs up, shooing out of a corner, nibbling at a calm fish. Schools of small fish can join up (`f.with`). Never more than a few at once.
- Every betta variety is a kind of its own (owner). `stock` in `fish-facts.js` says which kinds live and breed as one, so all bettas count as one stock. Young of two varieties take after the mother or the father, never a mix. Older saves are converted by `strain` in `tank-rules.js`.
- Plants pearl in the light and earn a little: `air` in `tank-rules.js`, at most 2 bubbles an hour for a whole tank (owner: really small).
- Night is for sleeping (`bed` in `tank-scene.js`): every kind has its own place and pose, falls asleep and wakes at its own moment, and hardly moves. Loaches, plecos and shrimp stay awake.
- By day and under the lamp some nap (owner): in the shade of floating plants or behind a plant (`nook`), a school together. Food, a scare, your finger or a partner wakes them. A fish only changes from in front of a plant to behind it where nothing is in its way (`clearOf`), so nothing pops.
- The cinema (owner) shows only the tank, and a director in `tank-scene.js` (`going`, `cutTo`, `shoot`) picks scenes of about half a minute (owner): one animal, a school, a slow glide, or a gesture. One zoom for the whole film, so pixels never change size, and never the whole tank with bars (owner). The camera stands like on a tripod and turns gently when its subject swims off. In a scene about an animal the far background is soft, like a close-up lens (`lensBlur`). Scenes melt into each other, captions are large plain white words with an icon near the top center (owner), away after a few seconds, and with reduced motion the camera stands still within a scene. New gestures go into `going`, with a rank.
- Picking an animal zooms in on it, or on its school, in whole steps so pixels stay square. Zoom can be switched off, and every pointer position goes through `toWorld()`.
- Long lists come in pages (owner): up to 9 tiles in the tray, as many as fit in the book. Arrows, a swipe, the wheel or `[` and `]` turn them. Do not add rows that scroll sideways.
- Shapes are chosen from six pictures (owner). The wheel changes the size.
- Single-key shortcuts work only while the window is in use, never while typing, and More lists them and can switch them off. Add new ones to `KEYS`.
- The bell at the top right keeps the last 40 pieces of news and the visitor with its two buttons (owner). `news()` and `log()` fill it, and the badge counts what is unread.
- News is told per tank, with a tank label that opens that tank (owner). Tanks with unread news carry a ! on the shelf and on the Tanks button.
- Clouds (`cue`, `clouds` in tank-scene.js) ask for a look (owner): ! first, then a heart for courting, an egg, or a baby fish. New eggs keep theirs until tapped or watched for 40 seconds, the visitor until it is answered. Pairs court about every 75 seconds or more, so the clouds stay special. A flaring betta gets an angry face, never the ! or the sparkles (owner). Two males in one tank fight one to two times a minute: flare, circle, chase.
- Light in the tank (color look): it comes from above, along the diagonal beams. `finish()` gives every picture a light row on upper edges, a shaded row underneath, and an outline in a deep version of its own color (`_`), lighter on top. Eyes and markings are left alone.
- Shade is cool, never muddy: `cool()` takes away red first and blue last. Six steps (`DARK`, order 0 5 1 6 2 7 3) let shadows build up in small steps.
- Dots only where two steps meet (`crisp()`), so the water behind the fish stays calm. Water and backdrops have halfway colors (`w1w2`) for the same reason.
- Things stand in the ground: a wide soft shadow, a tight darker one at the foot, and a thin line that follows the real foot of the picture (`touch()`).
- Fish keep their full color; water, ground, plants and decor are a little darker (`QUIET` in `tank-scene.js`), so fish never blend in. Blues get deeper, not gray.
- Fish: every kind has its own body outline, back fin, mouth and eye position, so it can be told by shape alone. `tube()` lights the ridge and shades the belly, `fishTone()` keeps warm colors warm in the shade. A darker row marks where fins leave the body, fins get paler toward the edge, and black fish have a lighter line on top.
- Angelfish (owner): a pointed diamond of a body, with back and belly fins as broad sails on the whole rear slope, swept back past the root of the tail with a hollow rear edge, and two fine threads under the chest (`angelfish` in `art-fish-big.js`). Never narrow blades straight up and down.
- Bettas follow the halfmoon show standard: tail, back fin and belly fin equally long, in one oval. A gap of water and a dark edge keep the three apart. Sources are at the top of the betta part in `art-fish-big.js`.
- `relief()` decides where a picture is light or shaded, by comparing how much there is on both sides of a dot. Plants, wood and rocks are lit from the upper left, fish from straight above because they turn around.
- Black and white is untouched by all of this.
- From the shop, animals arrive a third grown and plants 70% (`BOUGHT`, owner). Babies, cuttings and side plants still start small.
- Fish sizes follow one rule: length in pixels = 19 x (adult length in cm) ^ 0.65, tail included, long fins a little extra. So a small tetra stays readable and an oscar is clearly huge, and each kind fills its smallest tank about as much as in real life. Shrimp are measured without feelers and kept a bit smaller (owner). A new animal gets its `long` from this rule.
- Nothing moves more than 12 pixels in one step, and large animals keep more room between them than small ones.
- Sound (`sound.js`) is off until the player presses the speaker (owner). It starts after a click, stops when the tank is closed or the tab is hidden, and has a button in the row, a slider for music and one for effects. Only free files, listed in sound/SOURCES.md: all CC0 except the Gnossiennes, which need the credit under More. The music is Satie's Gymnopédies 1 to 3 and Gnossiennes 1 to 3 on a grand piano (owner).
- Minimized, the living tank goes on in a box in the bottom right corner (owner). Full size gives the tank the whole desktop.
- Fish turn by getting narrow and long again (`turning`). Only small schooling and playing fish point their nose up or down, and larger ones stay level (owner). A tilted picture is really turned, dot by dot (`leaning`), never slid sideways: sliding made fish look deflated (owner). A fish that goes mostly up or down does not turn around on the way. Plecos always hold on to something (owner): the sand, the glass, the back wall, or the top, side or face of wood and stone (`f.hold`). Flat on the back wall or a stone face they are seen from above (`fromAbove` in `art-fish-big.js`, state 10). There they belong to the background (owner): darker, without highlights, shaded underneath, with a soft shadow on the wall, and only slightly blurred, so the pattern stays readable (`hazy`). They only swim in short dashes between two places.
- Opening another menu, or closing the tray, puts away what is held (owner). Who lives here lists animals only.
- Food that is grazed on (cucumber, wafers) lies in front of plants and decor so it stays in sight, but behind the animals that eat it (owner, `meal` in `tank-scene.js`).
- Food, scissors, sponge, the calling hand, and everything from the shop and the backpack are held, and every tap uses or places one until they are put away (owner). Animals are bought this way too: tap the water and one appears there. Choosing one does nothing by itself.
- Plants and decor taken out of a tank go to the backpack, and placing them again is free (owner). Their buttons stand beside them, not in the tray.
- `tank-family.js` holds breeding and baby plants. A pair starts by itself when its checklist is met (owner). Live young and carried eggs take 3 days, laid eggs 1 to 2, then the parents rest a week. Other fish may eat eggs, never babies. Breeding waits when a tank is full, and each tank can switch it off.
- Bettas and gouramis breed in a bubble nest. The male builds it by himself under a floating plant, also without a female (owner), and it takes about 10 hours (`foam` in `tank-family.js`, `i.nest`). A pair needs a nest that is at least half done. Then he dances, they embrace, and he catches the sinking eggs and blows them into the bubbles (`under` in `tank-scene.js`).
- `GESTURES` in `tank-scene.js` lists what each kind is known for, with its source. A gesture needs a source; bowing in discus is keepers' knowledge only. Keep each one rare enough that a tank stays calm.
- Eggs know what they lie on by number, so a piece with eggs cannot be put away or moved to another tank.
- Eggs are only drawn when a pair has really laid (owner). They leave the mother, drift to a leaf and stay there until they hatch or get eaten. Practice courting never shows eggs.
- Babies have their own drawings in `art-babies.js`, made from what real fry look like, with sources in the file (owner). The look lasts until an animal is half grown (`BABY`).
- From half grown to grown a fish goes through four young looks (`art-young.js`, owner): short fins that lengthen, a slimmer body, and color that comes in with the fins last. Nothing jumps from fry to finished adult. The fish card, the list and the book show the same look as the tank.
- Plants are one stored picture that the scene shifts row by row (`swayOf`), so they move in every frame without extra memory.
- Kissing gouramis lock lips face to face and push. It is a contest, so never show hearts for it.
- Fish swing their tail sideways, seen as shorter and longer (`swimSide`), and never up and down (owner).
- Bigger fish need bigger tanks (owner): `minTank` in `fish-facts.js`. Stocking is in litres, `room` per adult. A tank is 60, 120, 240 or 450 litres, and there are up to 10.
- The ecosystem is two values shown only as words (owner: simple): water and glass. Fish and food cloud the water, plants clear it, light grows algae, shrimp and plecos graze it. Neglect makes fish slower and gives fewer bubbles, never illness. The numbers in `flow()` are the game's own.
- Animals have a character (`TRAITS`), notice each other after real behaviour, and use their favorite plants and decor (`loves`) with a special gesture (`HABIT` in `tank-scene.js`), such as bubble nests, piles under wood or digging pits (owner). A small heart shows it.
- Things to do besides feeding (owner): change water, wipe the glass, trim plants for free cuttings, lead fish with a held finger, which slowly builds trust, a bubble stone, names and photos. Never reward tapping the glass, because it disturbs real fish.
- Varieties are real ones, and some are close relatives the owner chose, such as the black neon tetra. `VARIETY` holds a list per kind. One new animal in 12 is one, and it makes double bubbles.
- Fish have long, waving fins and tails with natural colors: dark on the back, light below, fine darker rays (owner's choice). The big-eyed Storybook style is kept for another project on the branch `storybook-fish`.
- Fill the background like a real aquascape (owner): a pale backdrop far away, tall plants at the back, wood and stone off center, low plants in front, and open water to swim in. Backdrops stay low in contrast, so fish stay clear.
- Decor is natural stone, wood and simple pots (owner: no castle). Every plant and piece has 6 shapes and 5 sizes, free to change at any time (owner).
- Nothing covers the tank for long (owner): only the buttons of a selected piece and a small name label. Under it is one line for goals, messages and what is held, then one row: level, bubbles, lamp and seven buttons. Feed, Tools, Shop, Backpack and More open one tray below that row, one at a time. The book and the shelf take the place of the tank. The row fades after half a minute of quiet. While a tray is open the tank stays pinned in sight, and the tray scrolls under it. Tools and foods wrap in a grid, so nothing hides to the side.
- The shelf draws all tanks in their real proportions, alive, one redrawn at a time.
- Controls mix pixel icons and text (owner). Buttons in the animal card and beside a piece show their name in text, because touch has no tooltip. Anything that spends or pays bubbles keeps a word or a number. Icons are the `a-` symbols in `index.html`, 16 by 16.
- Everything done by dragging also works with keys: a ring in the tank moves with the arrows.
- One tank pixel is always a whole number of screen pixels. Positions are saved as a share of the width.
- From 18:00 the lamp of the tank is on until 23:00, or as long as the player likes. Then it is dark or moonlit. Loaches and plecos wake up.
- Playtest is a separate free shelf with nine finished tanks. Private previews always open in it; `?playtest` does the same on the live site, and `?normal` turns it off on a preview.
- Tanks are saved in this browser only. `read()` in `tank-rules.js` also loads every older format. `tools.boredoms.id/#tank` opens it directly.

- Females of 27 kinds have their own picture (`HER` in `art-fish.js`, `BIG_HER` in `art-fish-big.js`, sources beside them). `sex` 1 is a female. Kinds whose sexes look alike stay the same. The book shows both.
- Oxygen: at most 4 small beads per plant, so leaves stay clear (owner), and some plants send up a string of tiny bubbles from one tip (`breathe`). It is only a picture; what plants earn is `air` in `tank-rules.js`.
- Insects (`art-wings.js`, `wings`) visit once a day, on some days twice (owner, `bugDue` in `tank-rules.js`): dragonfly, damselfly and butterflies by day, a moth at night. They rest on floating plants or at the edge of the water, 40 seconds to 2 minutes. The first tap tells about them, the second sends them off. Their size follows real measures: a dragonfly is 4 cm, a small blue butterfly 2 cm (owner). The air above the water is 32 dots high (`TOP`), so nothing there may be taller.
- Floating plants have real sizes at 10 dots per cm and take the light away (owner). `shading` in `tank-scene.js` darkens what is below them: straight down by day, away from the lamp in the evening. It is one smooth, light fade without edges, softer with depth, because light scatters in water (owner). Fish that swim through it get darker too, their shine included (owner). Never bring back hard beams. The more of the surface is covered, the darker the whole tank.
- Neon Night (owner: Wong Kar-wai's colors, natural, for any fish) is the one theme in deep color. `art-neon.js` computes what is behind the glass in full color, out of focus, and `neonTable` holds every palette color at 32 steps of light: ground turns teal, plants stay green and dark, fish take on the light: white turns to mint, blue sinks into teal, and full orange and red stay bright and pop, while paler warm colors such as yellow and tan keep only a part of their warmth, so patterned fish stay in harmony with the teal (owner). Backdrops are seen straight on, like the tank. They are drawn in large pixels with few colors first and blurred a little after, so the blocks can still be seen (owner). No sign has readable letters. In the fish shop all tanks have one teal light and differ only in brightness; warm color comes only from fish and rubber bands, never from a lamp. The stall is Indonesian (Pasar Ikan Hias Jatinegara), with a couple on a date that squats in front of a low tank, backs to us, while strangers walk past as a dark blur, one about every 45 seconds (`walkers`; they stop when the tank is paused). No faces, no flags, and every glow has a lamp as its reason (owner). It gives no bonus to any kind.
- Blackwater colors everything under water (owner): `TANNIN` works like a filter over water, ground, plants, decor and fish. Fish keep a little more of their own color. Clouds, hearts and marks are signs and stay as they are (`sign`).
- Caves (owner): `f.cave` and `lodge` in `tank-scene.js`. Fish slip in through the door, disappear behind the wall, look out, sleep or hide there, and swim through hollow wood and under arches, schools one after another. `door` finds the opening in the picture, `hidden` decides which dots of a fish are seen.
- Cherry and Amano shrimp have see-through shells (owner), with their varieties: what lies behind them shows through (`glassOf` in `art-fish.js`, `through` in `tank-scene.js`). The Amano is clearest, with rows of brown dots. Crystal, blue dream and cardinal shrimp stay solid. Cards show them a little firmer so they can be read on paper.
- Small shrimp have a head that narrows into a sharp beak over the eyes, and long feelers in two high bows (owner: feelers from below the beak looked weird).
- The bamboo and vampire shrimp have their own drawing (`fanShrimp`), after photographs named in the code.
- Snails crawl (`slither` in `tank-scene.js`): over the floor, up the glass and under the surface, always with the foot on something. Assassin snails follow other snails and give up; they eat ramshorn eggs but never kill a snail.
- Fish swim nose first (owner). They turn around for anything more than half a body behind them, and back up only for the last bit, slowly. Only the black ghost swims backward, and shrimp shoot backward when they flick their tail.
- Shrimp off the ground also go where their nose points (owner): `paddle` in `tank-scene.js` turns the body first and moves along it. They swim up to the top of a stone and glide down from it. On their feet they lie along the slope.
- Gobies sit and hop (`perch`). The black ghost knifefish hides by day and swims forward and backward at night (`ghost`).
- Nerites, blue neon gobies and the black ghost do not breed, and `WHY_NOT` in `tank-family.js` tells the player why. Killifish eggs take longer than others.
- Every anubias is a kind of its own, but `plantOf(kind)` makes them all count as `anubias` for eggs, homes and favorites.

## Accessibility and text
- Text contrast is at least 4.5:1, so it is readable for more people.
- Keyboard focus is always visible: a 3px ink ring with a 3px offset. Menu and list items invert instead.
- Everything that drags also needs a button or keyboard way to do the job. Windows are the exception, because moving them is optional.
- Use plain sentence-case English and no em dashes. Buttons name their action: "Save signed PDF", not "Submit".
- Errors say what happened and what to do next.

## When adding a tool
- [ ] PDF tool: add a tab and panel in `index.html`; the PDF menu fills itself from the tabs.
- [ ] Separate tool: add a window, desktop icon, menu bar entry and minimised box, as `boredom-qr` does.
- [ ] Reuse `.window`, `.drop`, `.options`, `.foot`, `.out` and `.button`, plus the shared `result()` and `status()` functions.
- [ ] Add loaded files to `hasFiles()` in `app.js`, so Close warns before clearing them.
- [ ] Follow all the behaviour rules, including the error, empty, busy and result states.
- [ ] Keep all code and assets local. Do not loosen the CSP or add inline `style` attributes, which it blocks. The policy is in `index.html`, `_headers` and `vercel.json`; keep them in step.
- [ ] Check 320px, 62rem and a wide screen, on all four wallpapers, by keyboard and with reduced motion.
