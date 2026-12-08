# Web Royale 網頁大逃殺 — MVP build contract

## The game (what we're building)
A browser battle-royale for 2–10 players (MVP: 1 human + bots). All UI text is Traditional Chinese (Taiwan).
1. **Lobby** → player picks name, player count (2–10, rest are bots), loot time, optional theme ("夜市", "太空站"…).
2. **50 web pages are built in-page** from the built-in theme library (12 site templates × 5 nav/masthead styles, shuffled so
   no two neighbouring pages share a template). **No AI and no network are needed** — the game runs from a single HTML file.
   Optional: typing a theme ("夜市", "太空站"…) biases the pick; 「隨機戰場」 reseeds for a fresh set every time.
3. **備戰熱身 (warm-up) phase** — a training ground before looting. Everything is driven by spoken/typed keywords, from
   anywhere: say 「拿取」「跳」「蹲」「傳送」 (the glowing 定點 are hints, not gates). Objectives: ①拿取 the training sword
   ②跳 ③蹲 ④傳送 → the loot phase starts automatically.
4. **Loot phase** (default 75 s): the player controls a little character (side-view platformer) *inside* the generated web
   pages. Page elements (cards, banners, ads, list rows) are one-way platforms and every card has a yellow 跳躍點 pad (say 跳).
   **The things shown on the page ARE the weapons**: a bakery page shows a baguette in a product card → say 「拿取」 → your
   weapon is 法式長棍. Hyperlinks are portal doors to other pages (say 「傳送」). Going down through a card is 「蹲」.
   Taken items vanish from the page (dashed placeholder "已被拿走"). No fighting in this phase.
5. **Time up** → everyone teleports to a **2D side-view town** ("城區") and fights with what they looted.
   Everyone has **100 HP + armor** (no one-hit kills). Zone walls close in from both sides. Dead players drop a crate.
   Last one standing wins. Results screen.

## Files (one owner each — never edit a file you don't own)
| file | owner | contents |
|---|---|---|
| `index.html` | lead | canvas `#cv` 1280×720 inside `#wrap`, DOM overlay `#ui`; loads scripts in order below |
| `core.js` | lead | engine, shared helpers, HUD, time-up phase, main loop — READ IT, it is the API |
| `content.js` | agent C | theme library, AI page generation, TTS announcer |
| `voice.js` | lead | 語音引擎：麥克風辨識、簡→繁、同義詞比對、關鍵詞指令列 DOM (`window.PREP`)、共用道具動作 (`window.ACT`) |
| `voice-prep.js` | lead | **備戰／搜刮**的語音詞表 + `VOICE_PREP.open(handler, opts)` |
| `voice-battle.js` | lead | **決戰**的語音詞表 + `VOICE_BATTLE.open(handler, opts)`（決戰不聽「拿取」） |
| `prep.js` | lead | 畫面：備戰熱身 phase (`PHASES.warmup`) |
| `loot.js` | agent B | 畫面：網頁建構 + 搜刮 phase |
| `battle.js` | agent A | 畫面：決戰 phase |
| `ui-kit.js` | agent C | DOM 小工具、偏好設定、共用樣式 (`window.UI`) |
| `lobby.js` | agent C | 畫面：大廳 + 生成中 (`PHASES.lobby` / `PHASES.gen`) |
| `overlay.js` | agent C | 畫面：淘汰／結算／暫停 (`showDeathPanel`, `showResult`, `UI_OVERLAY`) |

Load order: core.js → content.js → voice.js → voice-prep.js → voice-battle.js → prep.js → loot.js → battle.js → ui-kit.js → lobby.js → overlay.js. Plain globals, `'use strict'`, no modules, no external libraries.
每個畫面各自決定要聽哪些詞（`PREP.open(handler, { syn, words, chips })`），所以備戰和決戰的語音是分開的：決戰喊「拿取」不會有反應，備戰喊「躲避」照樣能用。
Wrap file-private helpers so names don't collide: prefix private globals with your file tag (`L_` loot, `B_` battle, `U_` ui, `CT_` content) or put them inside an IIFE and only export the contract names below.

## Coordinates
Logical canvas 1280×720 (core handles DPR/scaling). Play viewport is x 0..1040 (`PW`), y 0..720; top 44px (`TOP`) is the browser-chrome HUD
(`drawChrome`). Sidebar x 1040..1280 is drawn by `drawSidebar(drawMini)`. Entities: `x` = centre, `y` = feet.
Physics: `stepPhysics(e, plats, floorY, minX, maxX, dt)`, one-way platforms `{x,y,w}`; jump height ≈ 153px, so tiers must be ≤ ~135px apart.

## Exported names per file (exact)
### content.js
- `THEME_LIBRARY`: ≥ 40 theme objects.
- Theme object: `{ name, slug, headline, tagline, hue, items }`
  - `name` ≤ 6 CJK chars (e.g. `麵包坊`), `slug` lowercase ascii kebab ≤ 20 (e.g. `wheat-bakery`), `headline` ≤ 14 chars, `tagline` ≤ 22 chars, `hue` 0–359
  - `items`: exactly 4 item defs `{ name (≤6 chars), emoji (one emoji), kind: 'melee'|'throw'|'ranged'|'armor'|'heal', power: 1..5 }`,
    at least 2 of them weapons (melee/throw/ranged), and the items must be things that would really appear on that page (bakery → 🥖法式長棍 melee, 🥐可頌 throw, 🍞厚片吐司 armor, ☕熱拿鐵 heal).
- `async generateThemes({ theme, count=50, useAI, onProgress })` → `{ themes, source:'ai'|'library'|'mixed', note }`; `themes.length === count`, every theme validated.
  `onProgress(doneCount, partialThemesArray)` called as pages arrive (stream). Never throws.
- `validateTheme(raw, index)` → valid theme or null.
- `async aiAvailable()` → boolean; `async ttsAvailable()` → boolean.
- `window.speakLine(text)` → speaks via `tts` only when `S.settings.tts` is true; never throws; never queues more than the latest line.

### prep.js — 關鍵詞系統（所有階段共用）
- `window.PREP = { open(handler, opts), close(), setHint(key), setChips(list), submit(text), match(text), seq(raw), voice, KW, active }`.
  `open(handler)` shows the command bar and routes every command to `handler(key)` → `{ ok:boolean, msg:string }`;
  the bar prints `✔ msg` (green) or `✘ msg` (orange + shake). Keys are
  `'take'|'jump'|'crouch'|'teleport'|'dodge'|'eat'|'swing'|'throw'|'block'`, the words are
  `拿取 / 跳 / 蹲 / 傳送 / 躲避 / 吃 / 揮 / 丟 / 格檔` (synonyms + greedy tokenizer live in `P_SYN` / `P_seq`).
  `opts.chips` seeds the visible chips, `opts.focus:false` keeps the keyboard on the game (battle) instead of the input.
  `setHint(key)` highlights the matching chip and rewrites the input placeholder to 「現在可以說：「X」」;
  `setChips(keys)` swaps the chip row (max 6) as the context changes. Refuses every command while `window.__WR_PAUSED`.
- `window.ACT = { eat, swing, throwAway, block, dodge }` + `ACT_do(key, me)` / `ACT_chips(me)`: the shared verbs.
  躲避 (`dodge`) has no anchor: 50/50 it either pops the player up (`vy=-JUMP_V*0.92`) or ducks down
  (`dropT` drop-through + `squatT` squash), gated by `me.dodgeCd` (0.5 s) — usable in warmup, loot and battle. 吃/喝 heals (`useHeal`) or turns into armor when HP is full; 丟/丟出去 throws the held weapon
  (consumes it); 揮 swings; 格檔 sets `blockT` (damage ×0.3).
- Input paths: type + Enter in the bar, click a chip, or just speak. The mic is **always on** (continuous
  `zh-TW` Web Speech, auto-restart on `onend`, no press needed; 🎤 toggles it, preference in `localStorage` `wr_voice_on`).
  Interim results are debounced per result index, so one phrase fires once. While the bar has focus it forwards movement
  keys to `KEY` via `window.__WR_KEY(k)` (core.js), because core ignores keys typed into an input.
- `PHASES.warmup = { enter, update(dt), draw(dt) }` — the 備戰 training ground; ends with `PREP.close(); setPhase('loot')`.

### loot.js — 搜刮階段也用關鍵詞
- `enter()` calls `PREP.open(L_cmd)`; `update()` calls `PREP.setHint(L_hintKey(me))` and `PREP.setChips(L_chips(me))`
  every frame. `L_cmd` implements `拿取` (needs `L_nearItem`), `跳` (needs a `pads[]` pad; second 跳 in the air = 二段跳),
  `蹲` (on a platform → drop through), `傳送` (needs `L_doorAt`), and falls through to `ACT_do` for 吃/喝/揮/丟/格檔.
  Do not add E-key interactions back: the human moves with A/D only in this phase.
- Page object (battle.js and ui.js may read these): `{ index, name, slug, hue, headline, tagline, boxes, items, portals, pads, plats }`.
  `pads` = `[{x,y}]` jump spots on the surface below each card (`{x,y}`), one per card, deduped.

### loot.js (original contract below)
- `buildPages(themes, seed)` → fills `S.pages` (50 pages) and places every entity in `S.ents` on its own random page.
- `L_take(e, it, quiet)` — `quiet` suppresses the human toast/SFX (the keyword bar prints its own `✔`).
- `PHASES.loot = { enter, update(dt), draw() }`. Ends with `setPhase('timeup')` when `S.lootLeft <= 0`.

### battle.js
- `startBattle()` → sets up `S.battle`, moves every alive entity into the town (`e.space='battle'`), `setPhase('battle')`.
- `PHASES.battle = { update(dt), draw() }`. On the human's death call `showDeathPanel({ rank, killer, weapon })` (ui.js).
- Battle also keeps the keyword bar open for the human: `startBattle()` ends with
  `PREP.open(B_keyword, { focus:false, chips:B_chips(S.me) })` (`focus:false` so core keeps receiving WASD). `B_keyword`
  maps 揮→`attack(me,null)`, 丟→throws the held weapon as a projectile (weapon is consumed), 格檔→`me.blockT=0.75`,
  吃/喝→`ACT.eat`. While `blockT>0` incoming damage is ×0.3 (see `damage()`) and `drawBlockArc` paints the guard arc.
  When ≤ 1 alive: winner gets `place=1`, then after ~2 s call `endMatch({ winner })` (core.js).
- Set `e.place` for every entity when it dies (= number alive just before its death).

### ui.js
- On load: show lobby (DOM inside `#ui`) and `setPhase('lobby')`; `PHASES.lobby.draw` paints an animated background on the canvas.
- `PHASES.gen` (canvas): generation screen — 50 mini browser windows filling in as themes stream in.
- Start flow: settings → `setPhase('gen')` → `await generateThemes(...)` → `startMatch({ themes, seed, players, lootTime, name })`.
- `showDeathPanel(info)`, `showResult(result)` (result shape in core.js `endMatch`). Buttons: 觀戰 (death panel only), 再玩一次 (same themes, new seed), 回大廳.
- Esc → pause overlay (繼續 / 回大廳); while paused set `window.__WR_PAUSED = true` (lead will make the loop respect it).
- Write all AI/user-provided text with `textContent`, never innerHTML.

## Runtime capabilities (artifact platform)
`await window.claude?.use?.('sample')` / `('tts')` resolve to a namespace or `null` (null after ≤10 s if unavailable; also `window.claude` may be
undefined entirely when the page is opened outside Claude — e.g. in headless tests). Always branch on null and keep the game fully playable without them.
- sample: `const sample = await claude.use("sample")`; `await sample(input, { modelTier:'quick', onText({text}) })` → `{ text, truncated }`; rejects with `{code,message}` (`not_granted`, `rate_limited` → fall back, never loop). First call asks the viewer for consent — call it only from a click.
- tts: `const t = await claude.use("tts")`; `await t.speak(text)` (≤2000 chars, works after a click, new call replaces the current one, always `.catch`).

## Testing
Python Playwright + headless Chromium are installed. Load with `file://` URLs. Work in your own scratch copy (`/home/claude/mvp_test_<tag>/`) with
stubs for files you don't own if they're not written yet; only your real file goes into `/home/claude/mvp/`. Test hook: `window.__WR_SPEED = 4`
speeds the simulation. Check the console for errors, take screenshots, look at them. Emoji render as boxes in headless Chromium (no colour-emoji font) — that's fine.
