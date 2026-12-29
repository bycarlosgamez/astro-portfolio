# Follow one request: plan

**Stopped after Task 2.** Replaced by `../specs/2026-12-29-build-the-folder-design.md`.

> Built in this session, task by task (superpowers:executing-plans). Stop after Task 1 for Carlos.

**Goal:** a page that shows designers which design system files an AI reads for a request, why, and what goes wrong without them.

**Architecture:** the folder, the requests and their results are data (`files.ts`). A pure function works out what is read. The page renders everything once; a small script switches what shows and draws the line.

**Tech stack:** Astro 5, plain TypeScript and CSS, no new packages.

**Spec:** `docs/superpowers/specs/2026-12-29-follow-request-design.md`

## Global constraints
- From `origin/main`. Nothing is pushed or published without Carlos's yes.
- Teal only for the path. No label above a heading. Text contrast 4.5 or more. Keyboard and reduced motion work.
- "Prepared example" is always visible. Missing files make a mistake likely, never certain.
- At most two browser tests at once on this computer.

## Review focus
- A file is picked that this request doesn't need: it says so, and can't be taken away.
- A second file is taken away: the first comes back.
- Window resized, or text at 200%: the line still meets its files.
- Without JavaScript: the first request is still readable.
- Quick clicks: line, count and result always agree.

## Task 1: the folder and "Make a button"
Files: `src/content/experiments/design-system-files.md`, `src/experiments/design-system-files/{files,state,main}.ts`, `src/experiments/demos/design-system-files.astro`, `src/content/config.ts` (thumbnail optional), `tests/design-system-files/{files.test.ts,page.mjs}`.
Produces: `FILES`, `REQUESTS`, `readFiles(request, away): FileId[]`, `resultKey(away): 'all' | FileId`.
- [x] Tests for the data and `readFiles`, failing first
- [x] Data and state
- [x] Browser test, failing first: path, picking, taking away, putting back, widths, keyboard
- [x] Page, then captures in light, dark and phone
- [x] axe, contrast, commit. **Stop for Carlos.**

## Task 2: "Change a colour" and "Review a page"
Same data shape, with their results and seven missing versions.
- [x] The Task 1 data test covers them; browser test switches requests with a file away

## Task 3: what's inside, and the download
`starter/` holds the seven real files; `zip.ts` exports `zip(files: { path: string; text: string }[]): Uint8Array`.
- [ ] Every link inside the files leads to a file
- [ ] The zip opens with `unzip -t`, for both tools
- [x] Codex's skills folder confirmed in its own docs
- [ ] `DESIGN.md` passes its own linter

## Task 4: around it
- [ ] Drawing and text on Home and Experiments, all page checks, Lighthouse, final review
