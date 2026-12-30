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
5. Escape closes the smallest open thing: a list or menu first, then the colors window. In QR it minimises, so typed text is never lost. In the aquarium it closes the drawer, then clears the selection, then closes the window, which loses nothing because the tank saves itself.
6. After a keyboard action, focus stays near the work: on Download when a result is ready, or on the next item after one is removed.

## Aquarium
- Freshwater only (owner): guppies, tetras, corydoras, shrimp, and three rare visitors. `fish-facts.js` holds every kind with its facts. Check a fact against a real source before changing it, and name the source in the comment.
- It is for relaxing: nothing dies, hunger has no penalty, and removing something gives bubbles back with an Undo.
- Time is real. Animals take 3 days to grow, plants 5, moss on decor 10. A return visit adds up to 3 extra hours, feeding adds 2 every 4 hours, and a new day gives 20 bubbles.
- Stocking is measured in litres (owner). Each animal takes the `room` in `fish-facts.js`, a game value based on adult size, and babies count as adults. A tank starts at 60 litres and can grow to 120, 240 and 450: see `SIZES`. There are up to 10 tanks. They open as the book fills: `OPENS` lists how many kinds each one needs.
- Animals are happy with enough of their own kind in the same tank, following their real habits, and then make half again as many bubbles.
- Animals have a character (`TRAITS`) and notice each other, after real behaviour (owner): tetras school and avoid angelfish, corydoras nudge each other, bettas flare at long-tailed guppies, skirt tetras nip long fins, shrimp graze on wood and hide from large fish. Tapping one says what it is doing. Nothing gets hurt.
- Wild visitors come while you are away, about one every 8 hours, and wait until you answer. A rare one stays for one hour a day, at a time shown in the book.
- One new animal in 12 is a real color variety, such as an albino, and makes double bubbles (owner: no dark shadows). `VARIETY` in the `art-*.js` files lists them. Ember tetras, Endlers, panda corydoras and Sulawesi shrimp have none.
- Decor is natural stone and wood (owner: no castle). Every plant and piece comes in 6 shapes and 5 sizes, both free to change at any time (owner). See `SHAPES` and `SCALES`.
- Five plants float: `FLOATS`. Their roots hang from the surface, and shy fish and bettas rest in their shade.
- There are six foods (`FOODS`). Feeding is shared by all tanks. The fans of a food grow twice as much from it, bottom food sinks, and flakes are always free, so nobody can run out.
- By night (18:00 to 6:00) the tank goes dark, and a lamp button appears.
- Fish have long, waving fins and tails with natural colors: dark on the back, light below, fine darker rays (owner's choice). See `LOOK` in the `art-*.js` files. The big-eyed Storybook style is kept for another project on the branch `storybook-fish`.
- the `art-*.js` files computes every picture in both looks, so an animal can be any size and grows a pixel at a time.
- One tank pixel is always a whole number of screen pixels. The tank gets wider instead of stretching, so positions are saved as a share of the width.
- Shrimp sizes follow real ones, measured against the 4 cm neon tetra, and their backs are nearly straight (owner).
- Playtest is a separate free tank that starts with every kind fully grown, where each feeding is a day of growth (owner). Private previews always open in it; `?playtest` does the same on the live site, and `?normal` turns it off on a preview.
- Grown animals can be released into the river from the Tank panel or their bar, for 12 hours of their bubbles, and 50 extra for the first of a kind (owner). Young ones are given back for what they cost. There are no eggs: new arrivals are babies (owner).
- The tank comes first and the interface stays quiet (owner: the old one was overwhelming). Under the tank is one row of buttons without boxes. Everything else is in one drawer, closed at the start, with one panel at a time: Feed, Add, Tank, Book, More. The shop shows a picture and a name; the rest is on the page of the item. Put a new control in the drawer, not in the row.
- Messages float over the water and leave by themselves. The bar of the selected thing shows only what fits that thing.
- Controls mix pixel icons and text (owner). Icon buttons have a name for screen readers and a tooltip. Anything that spends or pays bubbles keeps a word or a number. Icons are the `a-` symbols in `index.html`, 16 by 16.
- The tank is saved in this browser only. `tools.boredoms.id/#tank` opens it directly.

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
