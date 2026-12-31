# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences, weighted equally:

- **Hiring managers and recruiters** evaluating Carlos for Design Engineer / design-systems roles. Their job: decide quickly whether he can both design and build at system level, then read the résumé or reach out.
- **Peer design engineers and the wider community** who come to explore the experiments. Their job: see how something was made, learn from it, and come back for new work.

The same work serves both: experiments draw peers in and simultaneously demonstrate credibility to employers.

## Product Purpose
bycarlosgamez.com is the personal portfolio and public lab of Carlos Gamez, a Design Engineer focused on design systems and thoughtful interfaces. It exists to show that he works across the full span — visual design, interaction, and frontend engineering, from system foundations to interaction details. Success: a hiring visitor leaves convinced of that span; a peer visitor finds something worth exploring and returning to.

## Positioning
A designer who builds. The site itself is evidence: live, working experiments and case studies that show judgment and process, rather than static screenshots of work. Industrial design background and hands-on making (music, woodworking) inform a maker's attitude toward interfaces — "turning an idea into something you can use, hear, or hold."

## Operating Context
- Sections: Home (`src/pages/index.astro`), About, Projects (case studies: `src/content/projects`, detail pages via `src/pages/projects/[slug].astro` + `src/layouts/CaseStudy.astro`), Experiments (one list, and a page per experiment), plus an internal Design System page.
- The résumé (`src/pages/_resume.md`) is **private, not published**: the underscore keeps it out of the build. Don't link to it or restore the route. Contact happens through the About page instead.
- Experiments are an Astro content collection (`src/content/experiments`) with `category` (exper / design / develop / other), `display` (`inline` or `full-page`), `published`, `featured`, `sidebarOrder`, and `meta` fields; demos are registered in `src/experiments/demo-registry.ts`.
- Projects and Experiments are **equal pillars**: case studies show judgment and process; experiments show hands-on build skill.

## Capabilities and Constraints
- Astro 5, static site, deployed at `https://bycarlosgamez.com`; no UI framework dependency.
- Old case-study URLs redirect to `/projects` (`astro.config.mjs`).
- Feature branches before merging to `main` (`.cursor/rules/git-branch-workflow.mdc`).
- Case studies are a content collection (`src/content/projects`) with `title`, `subtitle`, optional `description`, `poster` + `posterAlt`, `order`, and optional `posterPhone`, `posterCaption`, `role`, `team`, `timeline`, `stack`, `tldr` (max 4, each a label and text). Chapters are the body's `##` headings; the layout builds the chapter index from them.
- Client work is anonymized: no employer, client or colleague names in text, alt text, filenames or images.

## Brand Commitments
- Name: Carlos Gamez; handle `bycarlosgamez`.
- The **C∆RLOS** wordmark (∆ replacing the A) is a committed brand mark — preserve it.
- Title: **Design Engineer**, confirmed 2026-12-09. Specifics (design systems, interfaces) go in the surrounding sentence, not the title.
- Public contact channels: email (carlos.gamez.glez@gmail.com), LinkedIn (linkedin.com/in/bycarlosgamez), GitHub (github.com/bycarlosgamez). Shown at the end of About.
- Voice: first person, plain, warm, unpretentious; talks about making and process rather than buzzwords.

## Evidence on Hand
- Bio and About copy (home, About page).
- Private résumé with work history 2016–present (`src/pages/_resume.md`; not published, and its percentage metrics are unconfirmed, so don't reuse them).
- Images `src/assets/images/ds.png`, `src/assets/images/form.png` (from earlier design-system and form-redesign case studies).
- Experiments: `build-a-folder-for-ai` and `how-motion-works-in-css` are published. `spacing` and `canvas` are finished but hidden. `subscribe-form`, `floating-delta` and `empty-card` are hidden drafts.
- Case study: `design-system` (a design system for a software suite; anonymized, numbers verified against the source repos).
- **Absent:** testimonials, client names. Never invent projects, clients, metrics, or testimonials; mark placeholders as in progress instead.

## Product Principles
1. Show, don't claim — working artifacts over descriptions of skill.
2. Serve both audiences with the same work; never split the site into a "recruiter mode" and a "lab mode."
3. Process is content — how something was made is as valuable as the result.
4. Honest about state — unfinished sections say so plainly rather than padding.
5. The site is itself a design-engineering artifact and must hold up to inspection (code, accessibility, performance).

## Accessibility & Inclusion
WCAG 2.1 AA minimum, non-negotiable — accessibility is part of Carlos's professional claim. Experiments with motion must respect `prefers-reduced-motion`; interactive demos must be keyboard-operable.
