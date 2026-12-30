# Build the folder: design

> Replaced by `2026-12-30-build-together-design.md`.

**Status:** written on 2026-12-29, approved by Carlos the same day. The page is called "Build a folder an AI can follow".

Replaces `2026-12-29-follow-request-design.md`. That version explained a finished folder. In this one you build it, one step at a time.

## What it is

A short game in six steps. You start with an empty folder for a design system. At each step the AI gets something wrong, you choose what to add, and it tries again. At the end, an AI with no memory walks through the folder you built, and you can download it.

**Why:** designers struggle with three things: what the difference between the files is, how they connect, and how to create them. Building the folder answers all three in the order they come up.

**For:** designers who have a design system, or want one, and are starting to use AI tools. No coding knowledge needed.

**Based on:** the Interpretable Context Methodology and icm-architect (MIT). The page credits and links to both. The ideas are theirs; the words, the example and the drawings are ours.

## Goals

- The first choice makes sense within a few seconds, without reading the instructions.
- The whole thing takes a few minutes, and shows something useful even if you stop after two steps.
- Afterwards, someone can say in their own words what each file and folder is for.
- They leave with a folder they can fill in the same day.

## Not in the first version

Points, badges, timers, characters, sound. A live AI. Uploading your own folder. Other kinds of folders than a design system. Saving progress.

## It fails if

- It feels like a quiz, or like a game added on top of documentation.
- A choice is a trick, or a wrong one is told off instead of shown.
- It suggests a real AI is running, or that a missing file always causes the same mistake.

## Approaches

- **A. Build it, choosing at each step (chosen by Carlos).** A wrong choice shows why the files differ. Cost: every choice needs its own drawn result.
- **B. Build it by pressing Next.** Quicker to make, but people can click through without thinking.
- **C. Keep the finished folder and explain it (the earlier version).** Shows the connections, but not how to create anything.

## The window

**Added the same day, after Carlos tried steps 1 and 2:** the page looks like an editor, and you place things instead of choosing them from a list. Editors are where this work really happens, and placing is the actual skill.

    NOTES            | FILES                | DESIGN.md          | AI
    steps 1 to 6     | v design-system   | ## Colors          | You  Make a button
    what happened    |    > assets          | Main: #a63d24      |      for our site.
    and why          |    AGENTS.md     1   |                    | AI   AGENTS.md sent me
    [Next step]      |    DESIGN.md     2   | ## Shapes          |      to DESIGN.md.
                     |----------------------| Corners: 8px       | ( Submit )
                     | TO PLACE             |                    | You want ( Book a class )

- **Placing:** drag a piece into the folder, or select it and press "Put here" beside the folder you want. The second way is the one for touch and keyboards.
- **Where matters from step 1.** The folder starts with `assets/` and a logo, which most designers already have, so there's a wrong place to put things.
- **One clear question above the pieces,** and "Choose one" beside it. Carlos found step 1 unclear without it.
- The question and its pieces sit under the open file, like the panel at the bottom of an editor. By step 6 the folder needs the full height.
- One new piece at a time: placing another takes the last one out.
- What you place opens in the middle. Any file can be opened to read it.
- The notes stay outside the window, so explanations and controls are apart.
- **Drawn, not copied:** our lines, colours and type, folder arrows and quiet line numbers. No fake menus, coloured code or editor theme.
- Phones: the AI's reply, the files, the pieces, why, then the open file.

Where this section and the ones below differ, this one counts.

## One step

1. **What went wrong,** drawn, with one sentence.
2. **A choice** of three. Each option shows its real name and a few words.
3. **The AI tries again.** The choice appears in the folder and the result is redrawn.
4. **Why,** in one or two sentences, with the first lines of the new file and the line it adds to `AGENTS.md`. That line is how the files connect.

If the choice wasn't the best one, the step shows what it leads to and you choose again. There are two kinds, and the page is honest about which is which: it **doesn't solve the problem**, or it **works now and causes trouble later**.

One choice per step. Placement is only asked where it is the lesson, in step 6.

## The six steps

The example is a small site for booking classes.

| | What went wrong | Best choice | The other two, and what happens |
|---|---|---|---|
| 1 | The AI opens the folder and doesn't know what it is | `AGENTS.md` | `DESIGN.md`: it has rules, but nothing says what they're for or when to use them. `README.md`: written for people; an AI may read it, but can't be counted on to |
| 2 | It knows where it is, but the button is blue. Yours are red | `DESIGN.md` | Colours in `AGENTS.md`: works, but every task now starts by reading all of them. `output/`: that's for finished work, so nothing says it's a rule |
| 3 | The colour is right, but the label says "Submit" and there are no other states | `components/`, one file each | All in `DESIGN.md`: works, but a button task also reads about cards and fields. One `components.md`: the same, in another file |
| 4 | You ask it to review the booking page and fix it. It does both at once, so you can't check the review first | `01_review/` and `02_fix/` | `review/` and `fix/`: nothing gives the order, and by name `fix` comes first. One `steps.md`: gives the order, but there's nowhere for each step to keep its work |
| 5 | The order is right, but the notes are vague: "Looks clean and modern" | `CONTEXT.md` in each | More in `AGENTS.md`: works, but every task reads every job's instructions. More in `DESIGN.md`: mixes how things look with how to do a job |
| 6 | The notes are good. Where should they go, so that `02_fix` finds them? | `01_review/output/` | Beside `DESIGN.md`: next month they look like rules. In `components/`: one file there is no longer like the others |

What each step teaches, in the page's words:

1. **`AGENTS.md` points. It doesn't hold.** It says what this is and where things are. On its own it changes little, and the page says so: the AI now knows where it is, and that there's nothing yet about how things look.
2. **`DESIGN.md` holds the rules.** They stay the same whatever you ask for.
3. **Use a folder when you have many files of the same kind.** Then the AI opens only the one it needs.
4. **Numbers give the order.** Each folder is one job, and between them you can stop and check.
5. **`CONTEXT.md` explains one folder:** what it reads, what it does, what it writes, and how to check it.
6. **Keep new work apart from the rules.** Rules guide the work. `output/` is the work.

The finished folder:

    design-system/
    ├ assets/logo.svg      (already there)
    ├ AGENTS.md
    ├ DESIGN.md
    ├ components/
    │  ├ button.md
    │  ├ card.md
    │  └ field.md
    ├ 01_review/
    │  ├ CONTEXT.md
    │  └ output/notes.md
    └ 02_fix/
       ├ CONTEXT.md
       └ output/

## The ending

You ask: "Review our booking page and fix it." An AI with no memory starts at the top, and the line draws itself through the files, numbered in the order they're read. It stops after `01_review/output/notes.md`, where a person checks the notes, and goes on to `02_fix`.

Then you can **take any file out and see where it gets stuck**. By now the folder is complete, because each step ends with the best choice, so this is how you see why every piece matters.

## Getting the folder

- One download with your folder's files, each with short prompts to fill in. Made in the browser; nothing is sent anywhere.
- It includes a one-line `CLAUDE.md` that points to `AGENTS.md`, for versions of Claude Code that don't read `AGENTS.md` themselves. The page says why it's there. No choice of tool is needed.
- A sentence to paste into your own AI tool, so you can do the real walk: "Read this folder. Tell me what it's for, what you'd do first to review a page, and which files you'd open."

**Two short notes beside it**
- "What about `SKILL.md`?" It's for one job you want to use in many projects. `CONTEXT.md` explains a job that belongs to this folder. Claude Code looks for skills in `.claude/skills/`, Codex in `.agents/skills/`.
- "Do you need all this?" Not for something you'll do twice. Start with `AGENTS.md` and `DESIGN.md`, and add the rest when you keep repeating yourself.

## Look and behaviour

- The same frame and look as now. Notes on the left: title, one sentence, and the six steps with the current one marked. On the sheet: the folder with the three choices under it, and beside them what the AI made and why. The button you want stays in view next to the AI's, so the goal is always clear.
- Teal only for the line and its numbers. The best choice isn't marked with green, or a wrong one with red: the result and the words say it.
- Short movements only: the file settling into the folder, the line drawing itself. With reduced motion they simply appear.
- You can go back to any finished step, start again, or press "Show me the finished folder", which goes straight to the ending.
- Phones: what went wrong, the result, the choices, why, then the folder. After a choice, the new result is on screen without scrolling.
- Everything works by keyboard and meets WCAG AA. Each result is announced once. Without JavaScript, the six lessons and the finished folder can still be read.
- A line on the page: "This is a prepared example. A real AI may do better or worse."

## Technical decisions

- Built on `feat/follow-request`, at the same address, which was never published. The earlier version stays in the history at `41ddd05`.
- Kept: the frame, the folder, the line, the drawn results, the reading order logic and their tests. Removed: the three request buttons and the skills folder.
- The steps are data: problem, choices, results, words. A test checks that each step has exactly one best choice, that every choice has a result, and that every file mentioned exists.
- The page and the download use the same files. A test follows every link inside them.
- Plain TypeScript and CSS, no new packages.

## Order of work

1. Steps 1 and 2, playable, including the wrong choices. **Stop for Carlos to try it, best with a designer who hasn't seen it.**
2. Steps 3 to 6.
3. The ending: the walk, and taking files out.
4. The download and the two notes.
5. Home and Experiments, all checks, design review. Publish only after his yes.

## Facts

Checked on 29 December 2026: small entry file that only points, one folder for one job, numbers for order, a `CONTEXT.md` with inputs, process, outputs and check, stable rules apart from each run's output, and the walk test (github.com/RinDig/icm-architect, `SKILL.md` and `references/core.md`). `CLAUDE.md` pointing with `@AGENTS.md` (code.claude.com/docs/en/memory). Skills folders (code.claude.com/docs/en/skills, learn.chatgpt.com/docs/build-skills).

**Simplified on purpose:** the method also has a root `CONTEXT.md` and a `_shared/` folder for rules. This folder is small enough that `AGENTS.md` and `DESIGN.md` do those jobs.

## Left to the builder

Exact sizes and wording, the text inside the files, and how each result is drawn.

## Open, for later

Whether this replaces the spacing checker that is live now, and what happens to "Change one token".

## The opening, and the first review

This overrides earlier sections where they differ.

- Before step 1 there's an opening: what you'll do, the goal (one button without your rules, one with them), and six words with one sentence each: AI agent, folder, .md file, AGENTS.md, DESIGN.md, CONTEXT.md.
- "Start building" is the main button. "Show me the finished folder" is only here, so it doesn't compete with "Next step".
- "The goal and the words" goes back to the opening from any step. What's been built stays.
- The current step's name is visible under the numbers.
- The numbers in the folder are explained in steps 1 and 2, and appear in the order the AI opens the files.
- After a right choice, focus goes to "Next step". After any other, it goes to what was placed.
- On phones, the answer, the reason and "Next step" come together, above the folder.
