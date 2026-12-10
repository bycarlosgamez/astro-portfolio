---
target: /about
total_score: 23
max_score: 32
na_heuristics: 7,10
p0_count: 1
p1_count: 2
target_identity: "file:/Users/carlosgamez/workspace/github.com/bycarlosgamez/astro-portfolio/src/pages/about/index.astro"
target_fingerprint: "sha256:37bdc56c2f4265c8d7b11bbc970080663b4a64520df7a9657064a17605bec399"
target_path: /Users/carlosgamez/workspace/github.com/bycarlosgamez/astro-portfolio/src/pages/about/index.astro
timestamp: 2026-12-09T15-50-09Z
slug: src-pages-about-index-astro
---
# Critique: About page (copy focus)
Method: dual-agent (A: design review · B: detector + headless screenshots; overlay skipped, no live-injection browser)

Score 23/32 (heuristics 7, 10 n/a). H1 3 · H2 3 · H3 2 · H4 3 · H5 4 · H6 2 · H8 2 · H9 4.
Detector: 0 findings (source and built HTML).

Priority issues
- [P0] No path to résumé or contact; page ends in empty space. Fix: closing block with Résumé →, Email/LinkedIn/GitHub (Carlos confirms channels). clarify + layout.
- [P1] Paragraph 2 restates the home bio; the real arc (industrial design → product design 2016 → UX engineering 2020 → design engineering 2022) is missing; no link to experiments. clarify.
- [P1] Opening line "I've always been drawn to making things." is the most generic sentence in the most valuable position; "drawn" repeats in the closer. clarify + typeset.
- [P2] Making paragraph abstracts its best material into generic lessons; needs one concrete transfer Carlos supplies. clarify.
- [P2] Flat hierarchy; below 45em grid rows stretch on tall viewports (paragraphs ~150px apart at 375×1600); lines up to 79 chars at 600px; per-paragraph grid areas fragile. layout.
