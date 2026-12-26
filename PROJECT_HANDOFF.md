# Mein Wörterbuch (A1–B1) — Project Handoff (v7.6)

> Lean handoff: decisions, guardrails, current state only.
> Details (feature catalog, audit history, milestone log) live in `CHANGELOG.md` — read on demand, not every chat.

## 1. Overview
- **Goal**: cozy, ad-free, privacy-first, mobile-first German learning web app (A1–B1): dictionary, 3D WebGL booster-pack flashcards with voice shadowing, grammar/dialogue trainer, pixel-art cat garden.
- **Version**: `v7.6` (swipeable 3D Pack Carousel, Museum Card Timeline, expandable Lesen toolbar, iOS audio/keyboard fixes).
- **Platform**: static GitHub Pages app — 100% HTML/CSS/vanilla JS, no React/npm/bundlers/paid APIs + local Python builder for JSON/MP3.
- **Environment**: Windows 11, project path `D:\d_other\mein-woerterbuch-lab\` (git repo re-initialized here 2026-12-16, remote `lab` = `github.com/piepiedee/mein-woerterbuch-lab`). Git: push to **`lab` remote**, work on `bionic/preview`; at milestones sync live site via `git push lab bionic/preview:main`. Repo-local git email = noreply (`piepiedee@users.noreply.github.com`) — real Gmail triggers GH007 email-privacy push block.
- **Coaching style**: plain English, explain jargon in parentheses, one small feature at a time.

## 2. Files & Load Order
Strict `<script>` order in `index.html`: **icons.js → app.js → garden_art.js → garden.js → grammar.js → lesen_pack.js**
- `icons.js` — single source of truth for icons (`ICONS.<name>`, 86 entries). Never hardcode emoji icons elsewhere.
- `app.js` — dictionary core (6-tier search, keyboard pinning), Lesen carousel/ceremony, podcast, filters, `window.WB`.
- `lesen_pack.js` — 3D WebGL pack engine (`window.LesenPack`).
- `garden_art.js` / `garden.js` — pixel-art renderer (`window.GART`) + garden AI & mini-games.
- `grammar.js` — grammar tab engine + 📓 Vokabelheft miner.
- `build_vocab.py` — offline builder: vocab.json, grammar.json, MD5-hashed Katja MP3s via edge-tts.
- `vocab.json` / `grammar.json` / `csv/` / `audio/` — generated data; never read in full (Rule 1).
- `preview.html` — 390×844 phone frame for all visual checks.
- `AGENTS.md` — project rules 1–10. `DESIGN_AUDIT.md` — audit status. `CHANGELOG.md` — archive/reference.

## 3. Key Technical Decisions (NEVER regress)
- **CSV→JSON contracts** (via `build_vocab.py`): word CSVs 6 cols (`Word|Zh|Example|Einheit|SentenceEn|EnDefinition`) → `vocab.json`; grammar CSVs `;`-delimited 9 cols (`lvl;unit;title;kind;rule;prompt;answer;extra;exz`); verbs 5 cols (`*` on `prf` = sein-Perfekt); prep-verbs 6 cols (`lvl;v;p;kasus;ex;exz`).
- **Storage & globals**: localStorage key `mein_woerterbuch_progress_v1` (persists `defLang`, `packMode`, `packSize`, `excludeKnown`, `autoPlay`, `showTimeline`, `swipeJudge`, `autoNextGap`); globals `window.WB` / `GART` / `LesenPack`.
- **iOS/mobile guardrails**: inputs ≥ `max(16px,1rem)` font; `visualViewport` `--kb-lift` keyboard pinning; `ensureSfxContext(true)` sets `audioSession.type="playback"` + recovers `"interrupted"`/`"closed"` contexts on tap; double-tap zoom blocked; `.tab-scroll` `overflow-x:clip` while `.card-stage` keeps `perspective:1200px` for 3D flips; all `smoothstep` calls enforce `edge0 < edge1` (Win11 ANGLE); re-apply `playbackRate` in `loadedmetadata`; `MediaRecorder` prefers `audio/mp4`, `start(200)`, 30s cap; strictly relative `./` paths + `.nojekyll` + `navigator.storage.persist()`.

## 4. Local Workflow
- Rebuild JSONs (~1s): `python build_vocab.py --no-audio`
- Grammar JSON + missing MP3s: `python build_vocab.py --grammar-only`
- Test: `python -m http.server 8000` → http://localhost:8000 (`Ctrl+Shift+R`)
- **Server lifecycle** (standing rule, 2026-12-22): NEVER stop/kill processes or servers yourself — explain what is running, where, and how the user can stop it (e.g. `Ctrl+C` in the terminal window, or the PowerShell one-liner below), then let the user decide.
- curl quirk: with proxy/Clash active use `curl --ssl-no-revoke` (else empty body via `CRYPT_E_REVOCATION_OFFLINE`).

## 5. Known Quirks & Next Steps
- **Copyright**: datasets from Cornelsen *Das Leben*, audio from unofficial edge-tts — private study only, **not** cleared for public/institutional redistribution.
- **Optional next**: B2 CSVs (`b2.csv`, `grammar_b2.csv`, `verbs_b2.csv`, `prep_verbs_b2.csv`); Vokabelheft hints follow the `中/EN/🌐` switch (`WB().getWordDefText(item)`); copyright-clean public demo branch.
- **Design**: only open item = optional border-radius migration onto `--radius-*` tokens (cosmetic, see DESIGN_AUDIT.md #2).

## 6. Recent Milestones (Lab, Dec 2026)
- v7.6 complete; Icons Pass 1 done (205 emoji → `ICONS.xxx`); Design audit batches 1–4 done (tokens, icon-button base + 44px tap areas, z-scale, warn palette). Details in `CHANGELOG.md` §C.
- Context experiment: 96k context + 1 slot verified working (`n_ctx_slot = 98304`); generation ~35–38 t/s at short context, ~29 t/s near 90k — start fresh chats for new topics (Rule 10).
- **Test sweep harness** (2026-12-18): `tests/sweep.js` (Node 22 + CDP, zero-dep, real input events, 390×844) — Phase 1 (Stand + 5 modals + search + nav) **36/36 pass, 0 errors**. Run: `node tests/sweep.js` (needs server on :8000). Reports: `tests/reports/sweep_<date>.md|json`; progress tracker: `TEST_PLAN.md` §5.
- **Filter multi-select confirm** (`928328b`): tapping a level chip (A1…) is now a *preview* — it lights the matching cards dimmed but selects nothing; you must tap "Alle …" (or a unit) to actually confirm. Per-dock `pendingLvl` (not persisted). Covers dict/practice/game/grammar docks.
- **Games auto-read + action row** (`b88c7ff`, 2026-12-20): all 6 garden games auto-read question before / example after answering; `.game-action-row` (🔊➡️💬) between options and reveal. *(Pre-answer read later removed for cloze/gender/sentence/care-cloze — audio spoiled the answer; see `2dbcbb9`.)* Details in `CHANGELOG.md` §C.
- **user_feedback ①②④ fixes** (`73b9767`, 2026-12-20): ① cats now eat bowl food when hungry — removed the `hunger<65` gate that fought the meal-slot hungerFloor (75 after 2 feeds); added `sendHungryCatsToBowl()` so hungry cats head to a filled bowl immediately. ② pack-CTA ▶️ follows the hand setting (`html[data-hand]`, thumb-side). ④ garden header merged into a single `.garden-top-bar` row (season pill + care hint + sub-bar removed). Verified by focused CDP (bug-state eating, 274px button move, one-row header) + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Game spoiler fixes** (`2dbcbb9`, 2026-12-21): user reported 🧩 Lückentext auto-playing the full sentence before answering (spoils the blanked word) + no word translation after answering. Audit found the same spoiler class in 🎨 Der/Die/Das (word audio includes the article), 🫧 Satz-Puzzle (sentence reveals word order), and the 🐱 care-quiz cloze type. Fix reverses part of `b88c7ff`'s pre-answer auto-read: removed where the audio gives away the answer, kept for stimulus games (Hör-Blitz / Spelling / Rescue) where it is harmless. Cloze feedback now always shows the word's meaning (`getWordDef`). Verified by CDP `playAudioFile` spy (0 pre-answer calls) + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Duplicate play buttons + click-spoilers** (`60b48cd`, 2026-12-22): audit found 5 spots where a feedback card added a second audio button for audio already playable on the question card (+ click-spoilers: 💬 on question cards whose audio contains the answer). `renderMiniAudioHtml(item, only)` gains an `"w"`/`"ex"` filter; grammar.js + garden.js duplicate rows removed, unique buttons kept. Verified CDP 12/12 + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Expanded tools bar hug-fix** (`311d75e`, 2026-12-23): at true 390px the Laut Lesen ➡️ expanded bar stretched to ~258px with ~100px dead space per row (⚡🎧🔀 grouped item can't split across wraps). app.css: expanded bar → grid + `display:contents` on `practiceToolsMore`; pill hugs content, collapsed untouched. Verified CDP @ forced 390×844 + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Timeline info toggle ⏱️** (`d5bf892`, 2026-12-23): study-card SRS block (Stufe/Gedächtnis/Intervall, `#cardTimelineBox`) now hidden by default; ⏱️ toggle in practice toolbar (`#timelineToggle`) + `state.showTimeline` (persisted). Verified CDP 14/14 + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Swipe redesign batch** (`a63a6ea`, 2026-12-23): ① deck counter moved from toolbar into card top row (left of ⭐); ② ⏱️ moved into the ➡️ drawer; ③ new 🔄 `swipeModeToggle` (between ▶️ and 🙈) — ON = rating swipes (L 🔁 Noch mal / R ✅ Kann ich, stamps show), OFF = plain navigate swipes (L prev / R next, no SRS change); `state.swipeJudge` persisted; ④ toolbar = fixed 5 buttons (▶️🔄🙈🎁➡️), expanded grid `repeat(5, max-content)` → row 1 = bar buttons, row 2 = drawer ⏱️⚡🎧🔀 (supersedes the 3×3 grid); ⑤ audio row (🔊💬🎤 + 🗣️🔁 + echo/shadow status) moved out of the card into `#cardActionsRow` below the bag, above the dock; swipe-up (dy < −60, not revealed) opens the sealed bag; shine = `bagGlow` pulse + `holo-sheen` + twinkles (reduced-motion guarded). Verified CDP 26/26 + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Swipe batch 2** (`f0348b5`, 2026-12-23): user follow-ups on the redesign. ① nav swipes swapped: right = previous word ("the last one"), left = next (rating mode untouched); ② removed the moving `holoDrift` scene (user saw a diagonal light band sweeping the card) → static soft sheen, opacity 0.16, no animation; ③ audio row (🔊💬🎤) moved below the ⬅️🔁✅➡️ rating row and stretched to a full-width 3-column grid; ④ nav mode = DOM "big bag" card (**later replaced by the real 3D pouch — see next entry**). Verified CDP 30/30 + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Nav pouch experiments v1–v3 built, then reverted** (`eb9584d`…`852b867`, removed 2026-12-24): 🔄 OFF was reworked into a 3D pouch printing the word card on its face (3 rounds: glass overlay → printed face 95% → full-frame + auto-fit + gentle sway). 康宝 found it ugly → removed entirely: `lesen_pack.js` restored to pre-pouch state, nav wiring gone from `app.js`/`index.html`/`app.css`. **🔄 OFF now = normal study card + plain navigate swipe** (right = prev, left = next, wrap-around, **no SRS**; rating row stays visible, its buttons still rate on tap). Verifiers: `verify_nav_pack.js` retired, `verify_swipe_redesign.js` 28/28 (T5d/e + T8 assert normal-card nav), sweep 36/36. Details in `CHANGELOG.md` §C.
- **Auto-shadow pause stepper** (2026-12-26): the ▶️ Auto-Lautlesen pause before the next card is now a user setting — ⏲️ `− Ns +` stepper sits **beside the shadow status pill** (`🎧 Wort… [− 3s +]`, visible only while auto mode runs), `state.autoNextGap` (default 3s, 1–30s, persisted). Word-audio pause stays fixed 2s. Verified CDP 11/11 incl. same-line layout + persistence + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Short grammar drill titles** (2026-12-26): the game popup header no longer cramps — unit/level labels removed from the grammar drill titles in `grammar.js` (unit stays in the question's rule pill). Verified CDP 4/4 @390px (all short titles one line, no overlap with 🔥×3 + ✕) + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Kasus-Blitz spoiler fix** (2026-12-26): in `grammar.js`'s prep drill, the pre-answer question shows only verb + preposition; example sentence, translation and 💬 are removed before answering. After answering, feedback shows the sentence + translation and plays the sentence audio once. Ordinary cloze mode is unchanged. Verified focused CDP 13/13 @390×844 + before/after screenshots + sweep 36/36. Details in `CHANGELOG.md` §C.
- **Verben definition feedback** (2026-12-26): in `grammar.js`, both Präteritum and Perfekt-aux feedback now look up `vocab.json` and show the definition through `WB.getWordDefText`, following the 中/EN/🌐 setting. Matching accepts exact heads and parenthetical-normalized heads; missing definitions are not invented. Pre-answer questions are unchanged; no HTML/CSS changes. Definitions use `wc-zh` normal text styling, not `anatomy-chip` hint pills. Verified real-click phone preview + screenshot + sweep 36/36. Details in `CHANGELOG.md` §C.

## 7. 💡 Rock's Suggestions
- **Pass 2 icons**: migrate template-literal emojis once a stable pattern is agreed (low risk, mechanical).
- **File splitting**: extract shared helpers (`shared.js`) only when duplication actually hurts.
- **Keep docs lean**: new details go to `CHANGELOG.md`, not this file.
- **Pending**: design evaluation with the frontend-design skill (user approved installation).
- **Sweep Phase 2** (TEST_PLAN §7): next modules Laut Lesen → Garten → Spiele → dictionary deep-dive. Swipes/canvas need `Input.dispatchTouchEvent` (mouse events won't fire the app's pointer/touch handlers). Beware: any outside tap auto-collapses open filter docks (app.js:3396) — tests must reopen docks before re-entering modals.