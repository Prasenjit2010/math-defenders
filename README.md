# Math Defenders: Clockwork & Cardboard Edition

[![Games played](https://img.shields.io/endpoint?url=https%3A%2F%2Fmathdefenders.vercel.app%2Fapi%2Fbadge%3Fm%3Dgames)](https://mathdefenders.vercel.app/stats.html) [![Math problems answered](https://img.shields.io/endpoint?url=https%3A%2F%2Fmathdefenders.vercel.app%2Fapi%2Fbadge%3Fm%3Danswers)](https://mathdefenders.vercel.app/stats.html) [![Visitors](https://img.shields.io/endpoint?url=https%3A%2F%2Fmathdefenders.vercel.app%2Fapi%2Fvisits%3Fbadge%3Dvisitors)](https://mathdefenders.vercel.app/stats.html)

A tabletop tower defense game for K–6 students. Solve math problems to earn energy, then build and evolve brass-and-wood towers that guard a felt path across a cardboard board. There are 108 tower evolutions, 73 math topics in six grade levels (K–1, 2, 3, 4, 5 and 6) and a 100-wave campaign.

**Play online: https://mathdefenders.vercel.app** (hosted free on Vercel; it updates automatically when files change on GitHub). A backup copy runs at https://prasenjit2010.github.io/math-defenders/. Or double-click `index.html`. It needs no install. With no internet connection it runs session-only.

## Impact: live, anonymous play counts

**https://mathdefenders.vercel.app/stats.html** shows live all-time totals straight from the game's database: games played, math problems answered, answers correct, waves defended, teacher classes, plus a day-by-day chart and a split by grade. The badges at the top of this page read the same numbers (through `api/badge.js`, refreshed every 5 minutes).

- **What's recorded:** per day and per grade, the number of games, problems answered, correct answers and waves cleared. Nothing about who played: no names, nicknames, class codes, emails, accounts, IP addresses, cookies or device details.
- **How a game is counted:** a game counts once it has its first answer. While it runs, the game sends its counts with a random one-time ticket (about every 30 answers, and at game end or when the page closes). The ticket is made fresh for each game, kept only in memory, and deleted from the server after 2 days.
- **Hard to inflate:** the database only takes counts through one function, `md_track`, which trims anything unbelievable. No single game can count more than 90 problems or 10 waves a minute, correct answers never exceed problems answered, a ticket stops counting after 8 hours, and at most 300 new games a minute are counted across the whole site. Copies running on `localhost` aren't counted, so testing doesn't add to the totals.
- **Counting started December 3, 2026.** Games played before that weren't recorded, so the real totals are higher.
- **Visitors:** the Vercel site uses Vercel Web Analytics (no cookies; one device counts once per day), switched on December 6, 2026. The Impact page shows its visitors, page views, visitors per day, devices and operating systems (including the Chromebook share). `api/visits.js` reads them from Vercel's Web Analytics API with a private token kept in the Vercel project's environment variables (`VERCEL_ANALYTICS_TOKEN`), never in the code or the page, and caches the result for 10 minutes.
- **Visitor history that never expires:** Vercel's free plan only keeps 30 days, so twice a day the Supabase database fetches `/api/visits?snapshot=1` from the game's own site (with the built-in `pg_net` and `pg_cron` extensions) and saves the daily visitors, page views and device / operating-system split in `md_visits_daily`. The Impact page merges that saved history with the live numbers. Because the database only reads from the game's own site, nobody can feed it numbers. See `supabase/update-2026-12-visits.sql`.
- **Staying awake:** a free daily Vercel cron job (`vercel.json`) loads `/api/badge`, which reads the database, so the free Supabase project never pauses for inactivity on quiet days.
- Code: `supabase/update-2026-12-stats.sql`, the tracker at the bottom of the class-saving section of `js/main.js`, and `stats.html`.

## Saving progress with a class code (optional)

- A teacher creates a class in Teacher Mode and gets a 6-character class code. Students type that code and a nickname on the start screen. **No emails, real names, sign-ins or accounts.**
- **The teacher picks the math for the whole class:** a grade and how far the class has gotten (for example "Grade 5 · Modules 1–2"), or one topic. Every student who joins with the code plays that math. The start screen shows the teacher's choice as soon as the code is typed or the student link is opened.
- **Student link:** the Teacher panel shows a link like `mathdefenders.vercel.app/?class=K7QM2P` with a **Copy** button. Opening it fills in the class code for the student, so they only type a nickname.
- **Teacher link:** `mathdefenders.vercel.app/?teach=K7QM2P` reopens the class on any day or device. Open it, type the class PIN, and the roster appears. Bookmark it.
- The roster refreshes by itself every 45 seconds while the Teacher panel is open, for 15 minutes; after that, click **Refresh**. A student appears as soon as they join. Their progress saves after their first 5 answers, then every 15 answers (at most every 40 seconds), after their first wave and every 3 waves.
- Class codes never use O, I, 0 or 1, so they can't be confused with each other. If a student types one of those, the game tells them.
- The nickname's rating, best wave, games played, accuracy by topic and weakest facts are saved to the class on Supabase. Saves go out after the first 5 answers, every 15 answers after that (at most every 40 seconds), after the first wave and every 3 waves, at game end, on quit and when the tab closes. Each save carries only what changed since the last one.
- Without a class code, or when the server can't be reached, the game plays session-only exactly as before.
- The game never stores anything in the browser: no `localStorage`, `sessionStorage`, cookies or IndexedDB. It loads no fonts, libraries or images from the internet. (On mathdefenders.vercel.app, Vercel's cookieless visit counter loads from the same site.)

### Setting up the class server

1. Create a Supabase project, open **SQL Editor**, paste in `supabase/schema.sql` and run it, then `supabase/update-2026-11-class-math.sql`, then `supabase/update-2026-12-stats.sql` (the anonymous play counters), then `supabase/update-2026-12-visits.sql` (saved visitor history).
2. Copy the project URL and the **publishable** key into `js/config.js`. This copy is already connected to the `math-defenders` project.
3. Leave `url` empty in `js/config.js` to turn class saving off completely.

### How it's protected

- Every table has Row Level Security on with no policies, so the public key can't read or change them directly. The game can only call nine database functions, and each one checks its inputs.
- The class PIN is stored as a bcrypt hash. Ten wrong PINs lock the class for 15 minutes.
- Saves are clamped to sensible values: a rating can move at most 400 points per save, and "correct" can never exceed "answered".
- Each class holds up to 200 students, and at most 60 classes can be created per minute across the whole server.
- A nickname has no password, so anyone with the class code who types the same nickname plays as that student. Teachers can remove nicknames from the roster.

### Built for 10,000 students

Each student sends a save about once a minute while answering (never more than once every 40 seconds), so 10,000 students playing at once make about 170 small requests per second. On a 2-core test machine with 10,000 students in 400 classes, the database handled about **5,000 saves per second** (4 ms each) and **12,500 joins per second**. On the live Supabase Free project, 500 students joining at the same instant all succeeded (slowest 8 seconds), and 500 simultaneous saves all succeeded (slowest 6 seconds). When the server is busy, the game retries after a random short wait so students don't all retry at the same instant. The game itself never waits on the server: play continues while saves happen in the background.

**School networks:** many school web filters block `supabase.co` while allowing the game's own site. On mathdefenders.vercel.app, the game sends class traffic through its own address (`/db/...`), and `vercel.json` forwards it to Supabase. If that route fails, the game tries the direct Supabase address. On other hosts (such as the GitHub Pages copy) it uses the direct address only.

On Supabase's **Free plan**, a project pauses after 7 days without activity (for example over a school break) and must be restored from the Supabase dashboard. The Pro plan ($25/month) never pauses.

## How to play

1. Enter a **display nickname**, pick a **grade** and **what to practice** (it starts on the modules a class has usually finished by this time of year) and a **battlefield**, and optionally **jump to wave 25, 50 or 75** to practice later stages.
2. Answer problems in the bottom bar (click, or press `1` `2` `3`). Correct answers give energy, and fast answers build a streak worth up to ×2. An answer counts as fast within 10 seconds (13 to 25 seconds for longer problems and word problems); the bar under the problem shows the time left. A wrong answer jams the bar for 1.2 seconds and shows the right answer.
3. Click a wooden pad to build one of 12 towers. Click a tower to choose an upgrade path, then evolve it through 3 tiers.
4. `F` cycles 1×/2×/3× speed, and `P` or `Esc` pauses. The pause menu can also jump to a milestone wave.

## 108 towers (`js/towers.js`)

12 chassis × 3 paths × 3 tiers = 108 evolutions, each with its own name, stats and canvas add-ons.

| Chassis | Attack | Path A, Heavy Damage | Path B, Crowd Control | Path C, Speed & Multi-Shot |
|---|---|---|---|---|
| Clockwork Dart Turret | rapid darts | Brass Bolter → Heavy Repeater → Cannonade Colossus | Barbed Darter → Spyglass Darter → Stunlock Sentinel | Twin-Spring Turret → Gatling Gearwork → Hailstorm Engine |
| Cryo Frost Emitter | slowing pulse | Icicle Lancer → Glacier Hammer → Avalanche Core | Deep Chill → Flash Freezer → Absolute Zero Spire | Frost Ticker → Sleet Spinner → Blizzard Engine |
| Alchemist Mortar | splash flasks | Big Flask → Brimstone Bombard → Philosopher's Payload | Ember Tincture → Molten Mixture → Napalm Cauldron | Double Distiller → Bubbling Barrage → Thousand-Flask Volley |
| Tesla Arc Spire | chain lightning, sees camo | High-Voltage → Thunder Column → Zeus Dynamo | Static Snare → Arc Web → Storm Lattice | Rapid Relay → Spark Cascade → Lightning Loom |
| Prism Laser Beacon | beam that heats up | Focused Prism → Solar Lance → Sunspear Array | Searing Lens → Shred Ray → Piercing Spectrum | Split Prism → Rainbow Fan → Kaleidoscope Cannon |
| Gravity Well Generator | pulls enemies back | Dense Core → Crusher Well → Event Horizon | Undertow Coil → Riptide Engine → Rewind Singularity | Pulse Gyro → Quick Orbit → Spiral Accelerator |
| Sawblade Launcher | bouncing blades | Serrated Disc → Ripper Wheel → Buzzsaw Behemoth | Jagged Edge → Ricochet Rack → Boomerang Mill | Twin Blades → Blade Carousel → Sawstorm |
| Honey Glue Catapult | sticky puddles | Hot Honey → Scalding Syrup → Molasses Meteor | Sticky Patch → Tar Trap → Amber Prison | Quick Lob → Drizzle Drum → Syrup Monsoon |
| Sniper Railgun | whole board, armor-piercing crits | Long Rifle → Siege Rail → Doomsday Accelerator | Spotter Scope → Armor Breaker → Paralyzer Rail | Bolt-Action → Semi-Auto → Coil Storm |
| Tornado Fan | knocks enemies back | Gale Blower → Cyclone Cannon → Typhoon Turbine | Gust Snare → Downdraft → Hurricane Wall | Whirligig → Twin Fan → Vortex Engine |
| Beacon Boost Tower | buffs nearby towers, reveals camo | War Drum → Battle Standard → Grand Commander | Watchtower Lamp → Lighthouse Eye → All-Seeing Beacon | Tempo Bell → Overclock Chime → Clockwork Conductor |
| Mana Siphon | bonus energy | Coin Funnel → Gilded Siphon → Midas Engine | Scholar's Hourglass → Wisdom Well → Grand Library | Trickle Tap → Steady Spring → Mana Geyser |

The **Tower Almanac** (book icon) shows every evolution with its art, stats and cost, plus an enemy guide.

## 73 math topics, 248 kinds of question (`js/questions.js`)

The math follows the **Arkansas Mathematics Standards** (based on the Common Core) and is ordered by the six modules of **Eureka Math²**, the curriculum Bentonville Schools uses. A class can practice only what it has learned so far, such as Modules 1–2 in November. The menu starts on the modules a class has usually finished by the current month (August–September: 1 · October–November: 1–2 · December–January: 1–3 · February: 1–4 · March–April: 1–5 · May onward: all 6), and anyone can choose a different range, a single module or a single topic. Kindergarten and Grade 1 share the K–1 level, with "Kindergarten only" and "Grade 1 only" choices.

- **Grades K–1**
  - Unit 1 · Kindergarten: counting & comparing to 10: Counting to 10, Comparing Numbers to 10
  - Unit 2 · Kindergarten: adding & subtracting to 10: Add & Subtract within 10, Make 10 & Number Partners
  - Unit 3 · Kindergarten: teen numbers & counting to 100: Teen Numbers & Counting to 100
  - Unit 4 · Grade 1: adding & subtracting to 20: Add & Subtract within 20, Missing Numbers to 20
  - Unit 5 · Grade 1: tens & ones: Tens & Ones, Comparing Numbers to 100
  - Unit 6 · Grade 1: adding tens to 100: Adding Tens & Ones to 100
- **Grade 2**
  - Module 1 · Place value to 1,000: Place Value to 1,000, Comparing Numbers to 1,000
  - Module 2 · Adding & subtracting within 200: Fast Facts within 20, Add & Subtract within 200
  - Module 3 · Shapes, time & equal parts: Shapes & Equal Parts, Telling Time
  - Module 4 · Adding & subtracting within 1,000: Add & Subtract within 1,000
  - Module 5 · Money & measurement: Coins & Bills, Measuring Length
  - Module 6 · Equal groups & arrays: Equal Groups & Arrays, Even & Odd
- **Grade 3**
  - Module 1 · × and ÷ with 2, 3, 4, 5, 10: × and ÷ with 2, 3, 4, 5 and 10
  - Module 2 · Rounding, + and − to 1,000: Rounding to 10 and 100, Add & Subtract within 1,000
  - Module 3 · × and ÷ with 0, 1, 6, 7, 8, 9: × and ÷ with 0, 1, 6, 7, 8 and 9, Multiply by Multiples of 10, Two-Step Word Problems
  - Module 4 · Multiplication & area: Area
  - Module 5 · Fractions as numbers: Fractions as Numbers, Comparing & Equivalent Fractions
  - Module 6 · Time & perimeter: Time & Elapsed Time, Perimeter
- **Grade 4**
  - Module 1 · Place value, + and − with big numbers: Times as Many, Place Value to 1,000,000, Rounding Big Numbers, Add & Subtract Big Numbers, Metric Conversions
  - Module 2 · × and ÷ with tens & ones, factors: Multiply by a 1-Digit Number, Divide by a 1-Digit Number, Area & Perimeter Formulas, Factors, Multiples & Primes
  - Module 3 · Multi-digit × and ÷: Multi-Digit Multiplication, Division & Remainders
  - Module 4 · Fractions: Equivalent & Comparing Fractions, Add & Subtract Fractions (Same Denominator), Whole Number × Fraction
  - Module 5 · Decimals: tenths & hundredths: Tenths & Hundredths
  - Module 6 · Angles: Angles
- **Grade 5**
  - Module 1 · Whole-number × and ÷: Powers of 10, Multi-Digit Multiplication, Divide by 2-Digit Numbers, Expressions with Parentheses
  - Module 2 · Adding & subtracting fractions: Fractions as Division, Add & Subtract Fractions (Unlike Denominators)
  - Module 3 · Multiplying & dividing fractions: Multiply Fractions, Divide with Unit Fractions
  - Module 4 · Decimals: Decimal Place Value, Decimal Operations
  - Module 5 · Area & volume: Volume, Area with Fraction Sides
  - Module 6 · Coordinate plane: Coordinate Plane
- **Grade 6**
  - Module 1 · Ratios, rates & percents: Ratios, Unit Rates, Percents
  - Module 2 · Fractions, decimals, GCF & LCM: GCF & LCM, Dividing Fractions, Decimal Operations
  - Module 3 · Negative numbers: Negative Numbers
  - Module 4 · Expressions & equations: Exponents & Order of Operations, Expressions with Variables, One-Step Equations
  - Module 5 · Area, surface area & volume: Area, Surface Area & Volume
  - Module 6 · Statistics: Mean, Median & Range

Nothing is taught before its grade. For example, adding and multiplying negative numbers (Grade 7) are not in Grade 6, which only compares and orders them; GCF and LCM are in Grade 6; and adding fractions with unlike denominators is in Grade 5.

**Every question has exactly one right answer.** Before each release, two test programs check every kind of question, about 3,500 of each (876,000 questions in all). The first checks the answer choices. The second solves each question on its own, without using the game's code, and confirms exactly one choice is correct. For example, "What is the value of the 2 in 8,223?" can't appear, because the 2 is in two places. Wrong choices are never negative except in the negative-numbers topic. They never include a second fraction with the same value, like 2/4 next to 1/2.

```
node tools/check-choices.js   # answer choices: 3 different choices, answer listed once, no odd values
node tools/check-answers.js   # independent solver: exactly one correct choice
```

**Session mastery:** when a student misses a problem type, a similar problem comes back two or three questions later (marked "Practice round"). It keeps coming back until they get it right.

## 100-wave campaign (`js/waves.js`)

| Waves | Era | What's new |
|---|---|---|
| 1–24 | Foundations | Paper Scouts, Wooden Shieldbearers, Clockwork Swarms, Gearlord boss every 10 waves |
| 25–49 | First Major Spike | Iron Ironclads (heavy armor: Railgun/Mortar), Camo Moths (need Tesla or a Beacon), Shield Wardens (Tesla breaks shields) |
| 50–74 | Tactical Mastery | Regenerating bosses, Brass Knights (immune to slow, stun and push), dense swarms |
| 75–100 | Nightmare Gauntlet | Mega-Dreadnoughts every 5 waves, speed-boosted swarms, heavy energy pressure |

**Balance** (headless simulation, `tools/balance-sim.js`): with a sensible build plan, a slow student (one answer every 6 seconds, 70% right) reaches about wave 45, an average student (4 seconds, 80%) about wave 60, and a fast student (2.5 seconds, 92%) about wave 70. An anti-armor layout (Railguns, Mortars, Lasers and Beacons) with a fully upgraded board reaches about wave 79. No simulated run has cleared wave 80, so wave 100 is meant to need perfect play.

```
node tools/balance-sim.js <map> <startWave> <secondsPerAnswer> <accuracy> [runs]
node tools/balance-sim.js meadow 1 4 0.8 3
```

## Wave 20 milestone and Teacher Mode

- After clearing wave 20 the game pauses on a **"Milestone Reached: Wave 20!"** card. It shows whether progress is being saved to a class and a **Keep Playing to Wave 100** button.
- **Teacher PIN:** the first time Teacher Mode opens on a device, the teacher makes up a 4–6 digit PIN (typed twice). It keeps students out of the teacher screen and becomes the class PIN for any class the teacher creates. On that device it lives in memory only, so it resets when the tab closes.
- **Your class**, in three steps once a class is open:
  1. **Choose the math for your class:** a grade and what to practice, then **Save for my class**. Students get it when they press Start.
  2. **Share with students:** the student link (fills in the code) and the teacher link (reopens the class; bookmark it).
  3. **Watch progress:** the roster (rating, best wave, problems answered, accuracy, last played) updates by itself, with **Refresh**, **Remove** for each student and **Download class report** (accuracy by topic and each student's weakest facts).
- **Open a class I made** works on any device with the class code and class PIN. For another class, open that class's teacher link, or reload the page and repeat the steps.
- **This computer's game** (folded away under the class steps) shows only the student playing on this computer: live accuracy, streaks, accuracy by topic, weakest facts and what is being re-practiced, plus a report download and a math menu for this computer only. Opening the teacher screen during a game pauses it.
- Teacher Mode is the **Student / Teacher** tab on the start screen (top left) and the **Teacher** button in the game's top bar.
- The **session rating** (Elo) and its 7 rank badges (Rookie → Legend) update live: correct answers and cleared waves raise it, and misses and leaks lower it.

## Files

```
index.html        screens and modals
styles.css        Clockwork & Cardboard theme
js/config.js      Supabase project URL and publishable key (empty = offline)
js/cloud.js       class saving: fetch calls to the database functions, retries
supabase/schema.sql  tables, security and functions for class saving
supabase/update-2026-11-class-math.sql  adds the class math picked by the teacher
supabase/update-2026-12-stats.sql  anonymous play counters for the Impact page
supabase/update-2026-12-visits.sql  saves Vercel's visitor numbers daily so they never expire
stats.html        public Impact page: live totals, daily chart, grades
api/badge.js      live numbers for the README badges (Vercel function)
api/visits.js     visitor numbers from Vercel Web Analytics for the Impact page (Vercel function)
js/towers.js      drawing helpers, 12 chassis, 108 evolutions, stats, tower art
js/questions.js   73 topic generators by grade and module, distractors, session mastery tracking
js/waves.js       9 enemy types, 100-wave campaign, milestones, enemy art
js/engine.js      maps, simulation (all 12 attack types, statuses, camo, shields), board renderer
js/main.js        UI, math bar, Almanac, Teacher view, rating, sound, main loop
tools/balance-sim.js  headless balance test (Node)
tools/check-choices.js  question check: answer choices
tools/check-answers.js  question check: independent solver
```

Each script shares one `MD` namespace and loads as a plain `<script>`, not `type="module"`. Chrome blocks ES modules on pages opened straight from a file (`file://`), so this is what lets `index.html` run with a double-click. The code uses modern JavaScript (classes, arrow functions, `const`/`let`) throughout.

## Built to handle thousands of students

The game runs in each student's own browser, and class saving is small, occasional and never blocks play (see above). Enemies (240), shots, effects and puddles are capped. In testing, 157 enemies on screen took 0.15 ms per update. Each frame's time step is clamped, a bad frame is caught and logged instead of freezing the game, and the game pauses when the tab is hidden.
