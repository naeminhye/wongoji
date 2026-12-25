# 원고지 · TOPIK II Writing Practice

A Korean writing practice page that mimics the 원고지 (manuscript grid paper)
format for questions 53 and 54 of the TOPIK II exam. React + TypeScript + Vite.

## Running the project

```bash
npm install
npm run dev      # dev server
npm run build    # production build (runs tsc -b first)
npx vitest run    # run the full unit test suite
```

## Structure

```
src/
  lib/
    wongojiLayout.ts    # PURE LOGIC layout engine, no DOM dependency
    caretNav.ts         # source index <-> grid cell, arrow keys / selection on the grid
    ruleStrip.ts        # rule example -> cells, via layoutWongoji
    essayCheck.ts       # rule-based self-check shown in the "Rà soát" tab
    storage.ts          # autosave + saved essays (localStorage), validated on load
    responsiveCols.ts   # picks column count/cell size based on available width
    pageRows.ts         # number of rows to render, shared by screen and print
    sheetGrid.ts        # "Giấy của tôi": cell geometry over an uploaded image
    sheetStore.ts, useSheets.ts   # uploaded sheets, kept in IndexedDB
    gutterMarks.ts      # gutter tick numbers — always multiples of 50
    time.ts             # clock formatting, time left until a deadline
    useSecsLeft.ts      # countdown hook built on time.ts
    *.test.ts           # one test file per pure module
  data/
    prompts.ts          # sample prompts for 53/54 + mode config
    phraseBank.ts       # phrases per question type
    rules.ts            # 원고지 rules, examples and proofreading marks for the modal
    draftTemplates.ts, fonts.ts, cellStyle.ts, inkColors.ts, trainingStages.ts
  components/
    WongojiPaper.tsx        # responsive INTERACTIVE grid on screen
    PrintPaper.tsx          # PRINT grid — fixed cell size in mm
    SheetPage.tsx           # one uploaded sheet + its cells, shared by screen and print
    SheetsModal.tsx, SheetEditor.tsx, SheetGuides.tsx   # upload a sheet, line up its grid
    CellGlyph.tsx           # renders a single cell, shared by both grids
    CountMeter.tsx          # the single, stable 자 counter
    PromptPanel.tsx         # pick a sample prompt / enter your own (text + images)
    ActivePromptCard.tsx    # the active prompt — beside the paper AND in print
    ImageViewer.tsx         # full-screen prompt image: zoom, drag, multiple images
    SideSplitter.tsx        # drag handle between the prompt column and the paper
    DraftPad.tsx, PhraseBankPanel.tsx, ReviewPanel.tsx   # the other side tabs
    PracticeModeToggle.tsx  # Luyện tập / Thi thử
    TrainingTimeline.tsx, TestTimerPanel.tsx, TimerPanel.tsx, TestResultCard.tsx
    EssaysModal.tsx         # saved essays: read, reopen, delete
    LookSettings.tsx        # font, cell style, colors, theme, raw input
    Switch.tsx              # on/off row used in settings and the sheet editor
    Icon.tsx                # inline SVG icon set for buttons
    RuleStrip.tsx, ProofMark.tsx   # drawings inside the rules modal
    Popover.tsx, RulesModal.tsx, ConfirmDialog.tsx
  App.tsx
```

## Notable design decisions

**1. `countWongoji()` is decoupled from the currently rendered `cols`.** The
rule "a space that lands exactly at the start of a line is dropped and not
counted as 자" is a handwriting-on-paper rule that assumes a *fixed* number of
columns. Because the practice grid here is responsive (10/20/25 columns
depending on screen width, capped at 25/row — a wider screen enlarges the
cells/text instead of adding columns), counting 자 directly against the
currently rendered `cols` would make the count jump every time the window is
resized — which breaks the requirement of "a single, stable total counter...
independent of the number of columns currently rendered." The fix: the 자
count is always computed against a virtual layout at `REFERENCE_COLS = 20`
(the standard 원고지 size), fully decoupled from the `cols` used to draw the
actual grid. See the comment in `src/lib/wongojiLayout.ts`.

Note: the on-screen grid additionally shows a running tally in the gutter (an
extra column to the right of the grid), like the ruler printed on a real
TOPIK answer sheet — it is ALWAYS a multiple of 50 (50, 100, 150, 200...)
regardless of the currently rendered `cols`, even when 50 doesn't divide
evenly into `cols` (e.g. 20 — see the pure function `gutterMarkAt` in
`lib/gutterMarks.ts`, which has its own tests). The number sits exactly on the
horizontal rule it represents (the bottom edge of that row), not floating
mid-row; the gutter column has to declare `box-sizing: content-box` plus a
transparent border of the same thickness as the real border on the grid to
its left, so the two columns stay the same height row by row — otherwise tiny
mismatches (from borders accumulating at a different pace) drift further and
further apart toward the bottom of the page. This gutter number is **purely a
visual, per-row reference** and not an authoritative figure — the stable total
자 counter in CountMeter is the number that should be compared against the
200~300 / 600~700자 target.

**2. The print grid is fully separate from the screen grid (`PrintPaper.tsx`).**
Printing the responsive grid directly at first caused cells to stretch and
lose their square shape — because when the grid's actual width (in on-screen
px) exceeds the printable page size, the browser's "fit to page" shrinks the
width but not the height to match. `PrintPaper` re-renders the entire content
at a fixed `PRINT_COLS = 25` (matching the screen grid's max column count —
see point 1 — but **fully decoupled** from the `REFERENCE_COLS = 20` used
solely for counting 자; changing the column count used for printing must never
affect how 자 is counted) with cells sized in **absolute mm** (not px) — the
grid's total width is fixed at 160mm (verified to fit snugly within the
~186mm printable area of A4), split evenly into 25 columns of 6.4mm × 6.4mm
each, with no further scaling needed from the browser, so cells stay square
and the same size on every print. `WongojiPaper` (the screen grid) therefore
always carries the `no-print` class; `App.tsx` renders the prompt and a separate
`<PrintPaper text={...} />` inside `.wg-print` (hidden on screen, shown only
under `@media print`) and passes `text=""` for the "Print blank
paper" button. `.print-only` also needs `display:flex; justify-content:center`
when printing — the print grid is narrower than the printable page, so with
plain `display:block` it would hug the left margin instead of being centered.

The `@media print` CSS also forces the color palette to black ink on white
paper (`index.css`, end of file) regardless of whether light/dark theme is
active — otherwise printing in dark theme would produce near-white text on
white paper.

**3. No more OCR / retyping the prompt from an image — and multiple images are
allowed at once.** There used to be a mandatory field to retype the prompt
when uploading an image (since no real OCR was wired up) — this was removed
per requirements because it was error-prone and hard to use. The prompt image
is now **shown as-is**, both while writing and while printing
(`ActivePromptCard.tsx`, without the `no-print` class), with no retyping
needed. For a quick Vietnamese translation, the user types it into the note
field themselves (not machine translation).

`WongojiPrompt.imageDataUrls` is an **array**, not a single image.
`PromptPanel.tsx` has 2 sources: **"Đề mẫu"** (currently hidden: set
`SAMPLES_ENABLED` in `data/prompts.ts` to bring it back; one click on a prompt
starts it, with diacritic-insensitive search and a random pick that prefers
prompts not written yet) and **"Đề của bạn"**, a single form that takes text AND
images together (file picker, drag-and-drop, or paste). Text is always shown
first, then images. Once a prompt is active the picker is replaced by the prompt
itself. Editing your own prompt keeps its id, so the essay being written is not
cleared.

**4. Prompts no longer force a rigid draft structure.** `DraftPad` used to be
split into several fixed fields per mode (수치/원인/결론 for question 53;
서론/본론1/본론2/결론 for question 54). Since a real prompt may not match that
framework, it's now a SINGLE free-text field; the suggested framework only
lives in the placeholder.

**5. Light/dark theme.** The switch in the "Hiển thị" menu sets the
`data-theme` attribute on `<html>`; the initial value prefers a saved choice
(`localStorage`), falling back to the system's `prefers-color-scheme` if none
is saved. The CSS variables for both themes live at the top of `index.css`.

**6. The rules modal no longer auto-opens on page load.** It used to pop open
the "원고지 Rules" modal automatically on first visit; now it only opens when
the "원고지 Rules" button in the header is clicked — no more automatic
behavior on page load.

**7. Work is never lost silently.** The whole workspace (text, drafts, prompts,
running test, display settings) is autosaved to `localStorage` and flushed when
the page is hidden. Anything that needs a blank sheet (switching prompts, starting
or retrying a test, reopening an old essay) first files the current essay under
"Bài đã viết" (max 100), so it does not ask. A custom modal
(`ConfirmDialog.tsx`, not `window.confirm`) is used only for what cannot be
undone: clearing the sheet, submitting or abandoning a test, or continuing when
storage is full. If storage is full, prompt images are dropped before text.

**8. `layoutWongoji(text, cols)` is a pure function** — it never touches the
DOM and takes `cols` as a parameter instead of hardcoding it, so changing
`cols` re-lays out everything according to the rules in `wongoji-prompt.md`
section 1 (not CSS wrapping). The tests in `wongojiLayout.test.ts` cover each
rule individually. `PrintPaper` reuses this exact function at a fixed
`PRINT_COLS`.

**9. Luyện tập / Thi thử (questions 53/54).** Free writing has neither.

- **Luyện tập** (default): four stages (`TrainingTimeline.tsx`), each with its own
  clock. Starting a stage opens the matching side tab (draft, prompt, review).
- **Thi thử**: a SINGLE countdown that cannot be paused. The sheet starts blank
  and is locked until started; draft, phrases and review are hidden until the
  essay is submitted or time runs out. After that the sheet is read-only but still
  selectable, so review findings can be located on it.

All clocks compute time left from a stored **deadline**, not by counting ticks:
browsers throttle `setInterval` in background tabs, which made a tick-counting
clock run slow. For tests the deadline is saved, so reloading does not stop it.

**10. Fixed page size for questions 53/54, but content that has already been
typed is NEVER cut off.** `ModeConfig` (`data/prompts.ts`) has
`minCells`/`maxCells` (a number of cells, not rows — `WongojiPaper` derives
the row count itself from the currently rendered responsive `cols`): question
53 is fixed at 300 cells, question 54 at 700 cells, Free writing shows 700
cells by default (`minCells: 700`) and then keeps adding rows without limit as
the user writes past the end (no `maxCells`).

A pitfall that came up: the number of cells **physically needed** on the grid
is always ≥ the counted 자, because legitimate 원고지 rules (indenting each new
paragraph after `\n`, leaving a row blank on consecutive `\n\n`, pushing an
opening bracket down to the next line, etc.) all consume cells without
counting toward 자 — a valid 676자 essay with a few blank lines between
paragraphs can genuinely need more than 700 cells to display in full. Hard-
capping the row count at exactly `maxCells/cols` would **silently hide the
tail end of the text** even though the essay is still valid. So `maxCells` in
`WongojiPaper.tsx` is only ever allowed to trim EXCESS BLANK ROWS that haven't
been written into yet, and must never cut below `contentRows` (the minimum
number of rows needed to display all the content already typed).

**11. Horizontal/vertical border groupings are intentionally out of sync.**
Bold vertical borders (by column) always group every **5** columns
(`groupSizeForCols` in `responsiveCols.ts` returns the constant 5 regardless
of `cols`, matching the standard 200자 원고지 layout of 4 groups × 5 cells per
row); bold horizontal borders (by row) group every **4** rows
(`ROW_GROUP_SIZE`/`PRINT_ROW_GROUP_SIZE` — a separate constant, which does NOT
share `groupSizeForCols`). The very last row of the page is also always bold
(mirroring the top border), giving a clear bottom edge.

**12. A CSS note on keeping two columns the same height row by row (gutter vs.
grid).** The grid column doesn't declare `height` directly — each row's
height is auto, based on the child cell (`cell`px/mm) PLUS its border (the
border isn't included in `cell` since this box auto-sizes rather than using a
declared height). The gutter column next to it therefore also needs
`box-sizing: content-box` (overriding the global `* { box-sizing: border-box }`
in `index.css`) plus a transparent border of the same thickness, so that
`height: cell` + the added border sums to exactly the grid row's total — if
left as `border-box`, the border eats into the declared `cell` instead, the
total still comes out to just `cell`, and the two columns drift apart row by
row (more and more toward the bottom).

**13. The hidden textarea sits at the caret cell, and vertical movement is
handled on the grid.** Input goes through an invisible `<textarea>`, which knows
nothing about the grid. Left alone, ↑/↓/Home/End follow the textarea's own line
wrapping, selections are invisible, and typing scrolls the page to the textarea's
caret instead of the visible one. So `WongojiPaper` moves the textarea to the
caret's cell, handles those keys and mouse selection through `lib/caretNav.ts`,
and paints the selected cells itself. Keys are ignored while an IME composition is
in progress.

**14. The self-check is rule-based and prefers silence to false alarms.**
`essayCheck.ts` flags only what a pattern can recognise reliably: speech-style
endings, colloquial words, missing spaces, length, paragraphs, copied prompt text,
figures from the question 53 prompt not mentioned. It does not judge grammar or
content, and the UI says so. Quoted speech is skipped.

**15. The prompt column is wider when the prompt is an image.** A text prompt
reads well at 372px, a scanned chart does not, so image prompts default to 42% of
the desk. The user can drag the splitter (or use ←/→, double-click to reset); each
kind remembers its own width in `localStorage`. The limits live in CSS
(`.wg-desk`): the paper always keeps room for 20 cells per row.

**16. The two main fonts are bundled.** Noto Sans KR (UI) and Gowun Batang (default
paper font) come from the `@fontsource` packages, imported in `main.tsx`; both are
OFL-licensed. They are split by `unicode-range`, so only the slices in use are
downloaded. The other paper fonts are optional and still load from Google Fonts in
the background. In the fallback stack, fonts with full Vietnamese coverage must come
before the Korean ones, which lack letters such as "ồ" and would be mixed in
mid-word.

**17. Rule examples are laid out by the real engine.** In `data/rules.ts` an example
given as `text` goes through `layoutWongoji`, so the drawing cannot drift from the
paper. Hand-written `rows` are only for wrong examples and for the one case where the
textbook differs from the engine: a period sharing a cell with a closing quote. That
rule carries a `note` saying what the paper does.

**18. Numbers and Latin words at the end of a line.** If a run is one cell short, its
last cell goes in the margin; if it is short by more, the whole run moves to the next
line, unless it is longer than a full line. The source material says "a little" goes
in the margin without giving a number; one cell is this app's choice, because that is
what fits beside the grid. An ellipsis landing on the last cell takes only that cell.
Like punctuation in the margin, these are not counted as 자.

## Not done yet / known limitations

- Prompt image OCR: none — images are shown as-is, the user reads them directly.
- Automatic 원문 → Vietnamese translation: none, replaced by a manually-typed
  note field.
- Essays live in one browser only: no sync and no export file. Images of your own
  prompts are not kept with saved essays.
- Two tabs open at once: saved essays are merged, but the sheet being written is
  last-write-wins.
- Checked in Chromium only (including print to PDF); Safari, Firefox and a real
  phone keyboard have not been tested.
