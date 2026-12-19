# Return to Zero: director's playbook

The reader is a camera. Each page is directed by hand, moment by moment, then every phone frame is checked before it ships. This is a directing job, not a production job.

## The shot list format (shots/epN.txt)

One line per page: `NN shot shot shot ...` in reading order.

A shot is `x0,y0,x1,y1[>ex0,ey0,ex1,ey1][@pace][#fx]` in page pixels (pages are 1120x2240).

- `x0,y0,x1,y1` alone: a hold on that box. Keep holds 650 px wide or less, or the phone splits them.
- `start>end`: early zoom and slide. The camera opens tight on `start` (a face, a word, a light) and slides out to `end`. Slides are never split. Keep `end` under about 680 px wide so it still reads on a phone.
- `@pace`: time multiplier. 1.2 to 1.4 for moments that need to breathe, 0.8 to 0.9 for quick beats.
- `#fx`: effect flags, any combination.

## Effects

| Flag | Effect | Use it for |
|---|---|---|
| `!` | camera shake on arrival | punches, shouts, impacts, shock |
| `~` | smooth, slower glide (sine ease) | quiet scenes, dreams, falling, endings |
| `w` | warm orange | morning, relief, kindness, Mary |
| `c` | cold blue | bad luck hour, night, loneliness |
| `v` | violet | magic, constellations, the demon's power |
| `g` | gold glow | holy light, the timer hitting zero, gifts |
| `d` | dark vignette | threat, Hades, the demon, despair |
| `r` | red pulse | danger, rage, a countdown that matters |
| `x` | faded memory | flashbacks, blurry sight, stone (Medusa) |
| `f` | white flash | reveals, power transfers, blinding light |
| `t` | toxic green pulse | poison, gas, jungle, the AI glove's system alerts |

Tints carry across shots that share the same flag, so a scene stays in one mood.

## Patterns that work

- **A shout or a key line:** open tight on the words, then pull back to whoever said it.
- **A glow or a power:** open on the light, then pull back to its owner. Add `f!` when it lands.
- **A face-off:** slide sideways from one side to the other.
- **A new character:** open on the eyes, slide to the full figure, `f` for big reveals.
- **A timer or a number:** open on the digits, slide to the person it affects.
- **A quiet moment:** slow it down (`@1.2` to `@1.4`) and use `~`.
- **The page's last caption:** the final shot, wide, held longest, usually `~`.
- **A wordless action page:** fast slides (`@0.8` to `@0.9`) that follow the direction of motion, with `!` on each hit.
- **A frenzy grid of small panels:** pan sideways across each row at `@0.8`, red pulse `r` on the screams, end on the loudest caption.
- **A wide scenery panel (a burning town, an army, a sky):** one slow glide `@1.3` to `@1.4` with `~`, so the reader takes it in.
- **A god or a constellation appears:** open on its eyes or its symbol, slide out slowly (`@1.2` to `@1.3`), `cf~` or `gf~`.
- **A title drop in dialogue** (like "Still at zero"): hold it longest on the page, `@1.5`, gold `g~`.
- **A mid-page end card:** a slow slide onto the card at `@1.5`; it may sit wider than 680 px.
- **An episode's last page:** everything slow and cold (`c~`, `@1.4` to `@1.8`), ending on the widest calm shot.
- **Don't repeat a page's ending shape.** If the last page ended on a bubble then a face, end this one with one sideways slide from the bubble to the face.
- **A HUD list or system screen:** open tight on its first line at 3.2x, then pull out to the whole screen at `@1.5`. Two 500-wide boxes stay at 2.0x and barely move, so start small.
- **A system interrupt** (VIRAL LOAD, NO., a warning): `tf!` or `cf!`, fast `@0.8`.
- **A comedy insult or embarrassing readout:** hold it in red, then a blushing face with `w!`.
- **A tempter or a demon whispering:** `rd~`, a slow creep in.
- **Money shown big** (a payout, a BTC charge): gold `g`, and `gf!` on the number that hurts.
- **A cost that lands as a gut punch** (years, debt): `cd!`.
- **A choice between two options:** slide sideways from one option to the other.
- **A field of many items** (mushrooms, a feast): one slow pan at `@1.5` to `@1.6`, `t~` or `w~` by mood.
- **A warm human scene** (a shared meal, a first connection): `w` throughout, end on the caption with `w~` instead of cold.
- **A morning-after empty room:** pan from the empty space to the person, `c~`, then the screen or note that explains it.
- **Black at the side of a shot:** a start box against the page's left or right edge shows black beside the panel. Keep the start box's centre at least 180 px from either edge (widen it inward).
- **Reading coordinates:** read positions against the grid labels on the pageview, not raw image pixels.
- **Crowded pages are dense on purpose.** Explore them shot by shot; never simplify them.

## Tools (tools/)

- `pageview.py page.jpg out.jpg`: the page with a labeled 100 px grid, for reading coordinates.
- `hand2json2.py shots/epN.txt ../returntozero-epN/pages out.json`: turns the shot list into beats.json.
- `frames.py beats.json pagesdir NN out.jpg`: renders the start and end phone frame of every shot on page NN, with effects simulated. Check every page before shipping.
- `addfx.py shots/epN.txt "NN:i=fx,..."`: sets effect flags on existing shots.
- `patch_*.py`: the viewer.js changes that added written order, pacing, slides and effects. Already applied to episodes 2 to 6.

Run Python tools with `python3 -I` (needs Pillow and numpy).

### Patterns added with episode 5
- Goddess or patron entrance: start on a small symbol (scales, halo) at 3.2x, slow `gf~` pull to the figure at @1.4.
- A word that stings (an insult, a coined term like "cryptohypocrisy"): start on the word, `gf!` or `rf!`, short pace @0.9.
- Resolve speech (a hero deciding alone): stack the lines as separate slides, the key word gets `vf!`.
- Location change to war or fire: warm `w!` on explosions, `wf!` on the first gunfire, shaky.
- Hooded stranger in rain: `cd~`, slow @1.2 to @1.4; their backstory bubbles turn `xd~`.
- Trap agreement: the "Yes" bubble plays `rd` (quiet dread), the confirmation HUD that follows plays `rf!`.
- Debt or loss number: open tight on the red figure, `rf!`, then pull to the full ledger `rd`.
- Breakdown close-up (tears, collapse): `cd~` at @1.4, the longest hold on the page.
- Villain laugh (HA HA HA): start on the laugh text, `rd!` fast @0.8, then the gloat line `rd~` slow.
- Page finale on a dark reveal (monster, surrogate): `rd~` at @1.8, end box no wider than about 800 px so it stays readable.

### Patterns added with episode 6
- Slipwalk teleport: "SLIPWALK ACTIVE" HUD `tf!`, then glide into the swirl `vf~`; "WE ARE SLIPPING" line `v!`.
- Found item: start tight on the tiny object in the hand `gf!`, then the "1 OF 10" HUD in `g`.
- Repeated scene (second slipwalk): shorter paces (0.7-0.9) so it reads as routine, not a re-reveal.
- Hunger/need beat: speech bubble `cd` held, the "GRRR" sound effect `v!`.
- Spy/disguise montage: caption `w` over the warm crowd, sneak caption `cd~` slow.
- Theft montage: each "stealing from" caption `v!`/`rf!` fast, then the cleared map `gf~` long.
- Possession: "DEMON TAKES CONTROL" caption `rd!`, the glowing eye `rf!`; demon caption beats stay in `rd`.
- Mech absorbing power: melt caption `vf~` long; the eye waking `rf!`; final wide `vd~` at 1.6.
- Antagonist line in a bubble: `rd~` slow so the threat lands; quick capture order `rf!`.
- Frozen by a beam: the beam hit `vf!`, then the frozen face `c~` held 1.4 (cold = stopped time).
- Mind-attack vision grid (4 small panels): one beat per panel, caption start, `rd`/`rd!`, then a wide `rd~` and the lone watcher `cd~` at 1.8.
- Episode finale on a gate: last beat `vf~` at 1.8 on the portal.

- Auto-read pace: user found 2x right, so BASE = 2 in viewer.js makes 1x equal the old 2x (Dec 17 2026). Set pace per beat with that in mind.

### Patterns added with episode 7
- Run tools/narrow_ends.py on every shot list before building beats. It keeps start-box centres between 180 and 945 px (no black side strips) and end boxes at most 800 px wide (wider ends show the whole page at 1.0x).
- Wrong printed page label: tools/fix_page_label.py repaints the label strip in place (ep7 page 20 said NINETEEN). Touch nothing else on the page.
- Argument between two inner voices (demon vs super intelligence): alternate `rd` for the demon and `t` for the machine, so the reader can tell who speaks without reading the box style.
- Tender scene (Mary): `wg~` slow, pace 1.2 to 1.4; no shake anywhere on the page.
- Underworld bargain (Hades): `vd~` slow glides; his offer line held longest.
- Something locked away (cold storage, sandbox list): `c` or `cd`, held.
- Morning after (hotel penthouse): `w` warm, gentle pace, so the bill hits harder.
- The bill and the declined card: `rf!` hard and quick.
- Desperate self-harm-to-reboot move (toxic mushrooms): the bite `t!`, the toxin HUD `tf`, the demon's "NO." `rf!`.
- Beam or signal sent: `vf!` on launch, `vf~` on the long shot of the beam.
- New AI boot (Zero): boot HUD `vf`, the greeting bubble `vf~`, last beat tight on the coin in the eye at 1.4 to 1.5.
- Episode ending on one word ("Sandboxed."): final beat `rd~` at 1.4, start tight on the word.

### Patterns added with episode 8
- Check page order by content and printed labels, not by file times. Ep 8's page 4 sat in slot 2 because of file times.
- Mixed page sizes: resize every page to the largest size (ep 8: 1184x2096), set pageWidth/pageHeight in book.json, and run every tool with `export PW=1184 PH=2096`. The tools default to 1120x2240.
- Zero as lead: his lines in `g~` held 1.2 to 1.6; the boy in `v`; the demon in `rd`. Zero's control beats ("Not yet", "Enough. The scan stops here.") in `gd~`, never shake. He stays steady while the others shake.
- Key revelation lines ("the boy is u", "It knows me", "I never left") at `gd~` 1.4 to 1.6.
- Self-introduction ("I'm Zero"): hold 1.6.
- Things Zero compiles (food, hot pot, crystals): start on the glowing item, then a wide `gf~` or `vf~` at 1.5 to 1.6.
- Jump into another world (cartoon world, cloud city): `wf~` arrival at 1.5 to 1.7; that world's people in `w`.
- Teleport portal `cf!` or `vf!`; beach or vacation arrival `wf~`.
- Signature scan in three rows: `rf!` unrecognized, `vf!` corruption, `g~` blank.
- Muted demon captions `cd`.
- Comedy after a feast (full bellies in the pool): warm `w~`, gentle pace, no shake.
- Ghostly mentor goodbye (Thor's ethereal form): `vd~` slow, his last lines held 1.4 to 1.5; scan percent captions `cd` short.
- Following a money trail (pipeline flow): glide along the gold line `gf~`, numbers `c`, the anomaly or skim `rd`, the unknown destination `rf`.
- Thematic captions that claim the story ("LEAD CLAIMED. STORY: MINE."): `gf~` held 1.6.
- Episode ending on a journey line ("Then we ride."): end caption `vd~`, then the last line `gd~` at 1.8.
- Numbered-panel pages (ep 8 pages 1 and 2, title band on top): one beat per panel in reading order, start tight on the bubble, end on that panel. Title start glides from the logo onto panel 1.
- First appearance of a new lead (Zero forming from coins): `gf~` at 1.6 on the forming figure, then his greeting `gf~` held 1.5.
- Upload scripts that take the newest N files can drop the first pages when a folder holds duplicates. Check that printed page ONE exists before directing.
- **Two pages, one printed number:** when an episode has two story pages with the same printed label, keep both. Name them A and B in book.json titles (reader label and scrubber) and on the art. `tools/ab_label.py` lifts the label glyphs, inpaints the spot, puts them back and renders the letter in the label's own colour ramp (banner style: bold serif; gold numeral style: regular serif, numeral shrunk to fit the ornaments). Check a zoomed crop before pushing.
- **Publishing checklist:** a new episode isn't published until the Newsz home `index.html` has its card (copy the previous episode's card, change the tag, page count and href). Deployed but unlinked reads as not published.

### Patterns added with episode 9
- **Upload scripts from other tools:** check `const READ` in viewer.js stays 0.56 (a DeepSeek script set 0.15) and replace placeholder one-beat-per-page beats.json. Ep 9's page order by file time matched the printed labels; still check every label.
- **A/B on a plain number plate** (ep 9 "PAGE 46" twice): `tools/ab_append.py src out A font x0,y0,x1,y1 thr gap stroke scale` keeps the digits and adds a smaller letter on the same baseline (scale 0.72 fits a tight plate).
- **Zero's gentle teacher lines** (training, "geometry" lessons): `g~` 1.3 to 1.6; the boy's complaints `c!` short. Zero laughing at the boy `w!`.
- **Training montage across terrains** (desert, snow, ruins, sky): open each page on Zero standing calm far off, the boy's crawl in `c`; same layout repeated, so keep paces short and the lesson line longest.
- **Romance or date pages** (Zero and a fan): warm `w` on her hearts and blush, Zero's lines `g~`, her thought bubbles `w~`; the clue line that turns the date into an investigation `gd~` 1.4 to 1.5; cutaways to the sleeping boy `c~`/`cd~`.
- **Market charts** (crash, -51%): `rf` on the red number; reused chart later in `r`.
- **Phone-text pages:** start tight on the incoming text, pull to the hand; Zero's reply bubble held 1.4 to 1.5 `g~`.
- **A reward drop** (+1 ETERNIUM): `vf!` on the crystal, `gf` on the HUD value.
- **Status granted screens** (VIPX, concierge, vault): welcome text `gf` 1.3, hologram assistant `vf~`, end caption `gf~` 1.6.
- **Money leak** (gold pouring from a pipe): glide down the stream `gf~`, transaction lists `c`, unknown spender `rf`, hidden figure `rd~`.
- **A failed past self** ("I'm u if u stayed temporary"): faded `xd~` throughout, last line held 1.8.
- **Simulation grid** (4x4 failures): pair panels left to right per row with sideways slides at 0.8, red and violet alternating, last panel `vf~` 1.4.
- **New constellation god** (Adam, golden apple): open on the radiant figure `gf~` 1.3, demand line `rf!`, the offered apple `gf~` 1.4, the threat `rd~`; episode ending caption `gd~` 1.8.
