# Follow one request: design

**Status:** replaced by `2026-12-29-build-the-folder-design.md` on 2026-12-29, after its first two parts were built. The page is called "How AI reads a design system", because that says what it is.

## What it is

A page that shows designers how the files of a design system work together when an AI tool uses them. You choose a request, watch which files get read and why, take a file away to see what goes wrong, and leave with the folder.

**Why:** Carlos sees many designers struggle with three things: what the difference between the files is, how they connect, and how to create them.

**For:** designers who have a design system, or want one, and are starting to use AI tools. No coding knowledge needed. For anyone visiting the portfolio, it also shows system thinking and clear explaining.

## Goals

- The first click shows something, and the idea is clear within a minute.
- Afterwards, someone can say in their own words what each file is for.
- They can take the folder and fill it in the same day.
- Every statement about a tool is true, and checked against that tool's own documentation.

## Not in the first version

A live AI, uploading or checking your own folder, building a custom structure, sorting games, accounts, saving. Other kinds of folders than a design system.

## It fails if

- It reads like documentation with a picture beside it.
- It suggests a real AI is running, or that every AI reads files in this exact order.
- People leave with files they still don't understand.

## Approaches

- **A. Follow one request (chosen by Carlos).** Covers all three struggles. Cost: it's a prepared example, and the page says so.
- **B. Folder builder.** Answer questions, get a folder. Practical, but doesn't explain the files.
- **C. Sort it yourself.** Drag content into the right file. Teaches the difference, not the connections, and may feel like a quiz.

## The folder

As small as it can be and still show every kind of file:

    my-design-system/
    ├ AGENTS.md                  Where things are
    ├ DESIGN.md                  How it looks, and why
    ├ components/
    │  ├ button.md               How to use one component
    │  ├ card.md
    │  └ field.md
    └ .claude/skills/
       ├ add-component/SKILL.md  How to do one job
       └ review-page/SKILL.md

| File | In one sentence | Like | When it's read |
|---|---|---|---|
| `AGENTS.md` | Tells the AI what this is and where to look. | A contents page | At the start |
| `DESIGN.md` | Holds the colours, type and spacing, with the reasons. | A brand guide | When something points to it |
| `components/button.md` | Says when to use a button, its variants and its states. | One page of the guide | When the work needs a button |
| `SKILL.md` | Gives the steps for one job. | A recipe | Its name is known at the start, the file is opened when the job fits |

**No separate tokens file.** The `DESIGN.md` format holds the values itself, so a second file would be a copy that drifts. One line on the page covers teams that already have one: "Already have a tokens file? Point to it. Don't copy it."

## How it works

    NOTES       | ASK  [Make a button] [Change a colour] [Review a page]
    title       |
    explanation |  my-design-system/             DESIGN.md
                |  ├ AGENTS.md ────────1─┐       Holds the colours, type and
    3 steps     |  ├ DESIGN.md ────────2─┤       spacing, with the reasons.
                |  ├ components/         │       Like a brand guide.
                |  │  └ button.md ─────3─┘       [What's inside]  [Take it away]
                |  └ .claude/skills/
                |                                RESULT  ( Book a place )
                |---------------------------------------------------------------
                | 3 of 7 files read                             [Get this folder]

**Notes:** one short explanation, then three steps: "Choose a request." "Pick a file to see what it's for." "Take one away to see what goes wrong."

1. **Ask.** The page opens with "Make a button" already followed, so nothing starts empty. Choosing a request draws the line from file to file, in order, with a number on each. Files that weren't needed stay quiet, because not reading them is part of the point.
2. **Look.** Picking a file shows its sentence, its comparison, what sent the AI there, and what it points to. "What's inside" shows a short real example, with the line that leads to the next file marked.
3. **Take it away.** One file at a time. The line skips that file, and the result changes. Without `AGENTS.md` there is no line at all: the request goes straight to a guess. Putting it back restores it.
4. **Get this folder.** A zip with the same seven files, short, with a note in each saying what to write there.

### The three requests

| Request | Files read | Result | One thing that goes wrong |
|---|---|---|---|
| Make a button | `AGENTS.md`, `DESIGN.md`, `button.md` | The right button | Without `DESIGN.md`, it's a button in someone else's style |
| Change a colour | `AGENTS.md`, `DESIGN.md` | Every sample part changes together | Without `AGENTS.md`, nothing says where the colour lives, so only one part changes |
| Review a page | `AGENTS.md`, `review-page/SKILL.md`, `DESIGN.md`, `button.md`, `field.md` | A page with three notes on it | Without the skill, the notes are vague |

Without `AGENTS.md`, the review still works: AI tools find skills by themselves, and the skill points to the files it needs. The page says so.

Results are drawn, not described, because designers see a wrong button faster than they read about one. Every file on a request's path gets its own missing version: ten in all.

### Being honest about it

A line on the page: "This is a prepared example. A real AI may read more, or in another order." Missing files make a mistake *likely*, never certain, and the text says so.

## Getting the folder

- The visitor picks their tool before downloading, because each one looks for skills in its own folder. Start with Claude Code (`.claude/skills/`) and Codex (`.agents/skills/`). The page says when a folder name starts with a dot, because Finder hides it.
- The Claude Code folder also gets a one-line `CLAUDE.md` that brings in `AGENTS.md` (`@AGENTS.md`), so it works in older versions too. The page says why it's there.
- Everything is made in the browser. Nothing is sent anywhere.
- After it, one line: open the folder in your tool and ask it to help you fill in the first file.

## Facts checked on 29 December 2026

| Fact | Source |
|---|---|
| `AGENTS.md` is a "README for agents", and the nearest one wins | agents.md |
| Claude Code reads `AGENTS.md` when there is no `CLAUDE.md` or `CLAUDE.local.md` in that folder or above it. It needs version 2.1.277 or later, and some sessions can't | code.claude.com/docs/en/memory |
| A skill's name is known from the start, its full text loads when used. Claude Code also knows its description; Codex leaves that out by default since 0.176.0 | code.claude.com/docs/en/skills, learn.chatgpt.com/docs/build-skills |
| Claude Code looks for a project's skills in `.claude/skills/`, Codex in `.agents/skills/`. Neither lists a plain `skills/` folder, so the page draws `.claude/skills/` | code.claude.com/docs/en/skills, learn.chatgpt.com/docs/build-skills |
| A skill is a folder with a `SKILL.md`, which needs a name and a description | agentskills.io/specification |
| `DESIGN.md` holds values and the reasons for them. The format is marked "alpha" | github.com/google-labs-code/design.md |

**Still to check before writing the page's text:** the section order `DESIGN.md` asks for against our starter file. The page carries the date these were checked.

The idea that folders show an AI where to look comes from the Interpretable Context Methodology. The page credits and links to icm-architect (MIT) and its paper. No text or files are copied from it.

## Look and behaviour

- One frame, as in "Change one token": notes on the left, dotted sheet on the right, strip below. Same slate, with teal only for the path that was followed.
- Folders and files are drawn as plain text and lines, not as icons from a file manager.
- The path draws itself once, quickly, when a request is chosen. With reduced motion it simply appears.
- Phones: notes, requests, folder, file, result, in that order. The path runs down the right of the folder, and the button that takes a file away fits on one screen with the result.
- Everything works by keyboard, meets WCAG AA, and each change is announced once.

## Technical decisions

- Starts from `origin/main`, so it can be published without the unfinished token experiment. The few pieces worth reusing are copied over.
- The page and the download use the same seven files, so they can't disagree. Only the skills folder's name and the extra `CLAUDE.md` depend on the tool.
- Plain TypeScript and CSS, no new packages. The zip is written by a small function of our own, without compression, and tested by opening it.
- A test checks that every file named in a request exists, and that every link inside the files leads to one.

## Order of work

1. The folder, "Make a button", picking a file and taking one away. **Stop for Carlos to try it, best with a designer who hasn't seen it.**
2. The other two requests.
3. What's inside each file, and the download.
4. Home and Experiments, all checks, design review. Publish only after his yes.

## Left to the builder

Exact sizes, the text inside the seven files, and how each missing version is drawn.

## Open, for later

Whether this replaces the spacing checker that is live now, and what happens to "Change one token".
