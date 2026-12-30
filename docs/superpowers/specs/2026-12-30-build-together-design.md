# Build a folder an AI can follow: one small action at a time

Approved 30 December 2026. Replaces the steps and interactions in `2026-12-29-build-the-folder-design.md`.
The look, the numbered path, the opening and the download stay. The last version of the old one is `be2b5d9`.

## Why

The old version asked beginners to choose before it had taught them anything, changed five panes at once, connected the files by itself, and jumped from a button to a two-stage review.

For designers who are new to code and folders. Afterwards they can say how the files differ, how they connect, and how to make them.

## How it works

- A loop: ask the AI, see what it lacks, add one thing, ask again. The question never changes, only the folder does.
- **One solid button on screen at any time.** It's the next thing to do, and it sits where the action happens: in the folder, in the file, or beside the AI. That pane is also lighter than the others.
- Real actions: "New folder", "New file" and a name you type, then lines added to the file. A wrong name gets a sentence that says what to fix. "Type it for me" is there for phones.
- The panel on the left says what to do, why, and shows this step's actions.
- The open file appears with the first file.
- "Back" undoes one action. "Start again" empties the folder.
- What an AI misses is "may", never certain. The page says it's a prepared example.

- The first folder is a normal one, made in Documents on "Your computer". Opening it in the AI is an action of its own, and the AI panel then says it's open. That shows what a project folder is, before `AGENTS.md` goes straight into it.
- The first folder's name is free. Every other name is exact, and stands out: large in a square box in the instructions with the reason, and again beside the field. A solid box means exactly this, a dashed one is only an example.

## Steps

Part 1, "Get your button right":

1. Give the AI a place to start: ask, make the folder, open it in the AI, add `AGENTS.md`, say what this is, ask again. Result: a blue button.
2. Tell it your colours: add `DESIGN.md`, write the colour, ask (still blue), connect the files with a line, ask again. Result: a red button.
3. Give each part its own rules: make `components`, connect it, add `button.md`, write the rule, ask again. Result: the right button.

The ending has the download (what you made, with your name for the folder, plus a one-line `CLAUDE.md`) and three lines on trying it in a real AI tool. Files are shown in the order you made them, so the numbers read 1, 2, 3 from top to bottom. A folder is connected before it's filled, so lines you add always stay on screen for a moment.

Part 2, optional, "Give it a bigger job": numbered folders, `CONTEXT.md`, `output`. Not built. Questions like "What if I put it here?" come after a step, never before.

## Try it first

Before publishing, someone new to this should be able to say what `AGENTS.md` is for without help.
`steps.ts`, `state.ts`, `texts.ts` and `download.ts` hold the material for part 2. The page doesn't use them yet.
