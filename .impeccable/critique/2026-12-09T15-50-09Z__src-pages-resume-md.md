---
target: /resume
total_score: 12
max_score: 28
na_heuristics: 7,9,10
p0_count: 0
p1_count: 3
target_identity: "file:/Users/carlosgamez/workspace/github.com/bycarlosgamez/astro-portfolio/src/pages/resume.md"
target_fingerprint: "sha256:095339946ef05af738efaa47429cd60105c4651759feabd8b6eb295791960c5c"
target_path: /Users/carlosgamez/workspace/github.com/bycarlosgamez/astro-portfolio/src/pages/resume.md
timestamp: 2026-12-09T15-50-09Z
slug: src-pages-resume-md
---
# Critique: Résumé page (copy focus)
Method: dual-agent (A: design review from markup/CSS, screenshots hung · B: detector + headless screenshots; overlay skipped)

Score 12/28 (heuristics 7, 9, 10 n/a). H1 2 · H2 1 · H3 2 · H4 1 · H5 2 · H6 2 · H8 2.
Detector: 1 finding on dist/resume/index.html — marketing-buzzword ("cutting-edge web technologies"), true positive. Markdown source not scannable.

Priority issues
- [P1] No employers, no name/H1, no contact (header commented out), page not linked from anywhere. clarify + layout.
- [P1] Unconfirmed, implausible metrics (5% load time → 20% engagement, 10% inconsistency, 8% market share…). Carlos confirms or removes. clarify.
- [P1] Summary is generic buzzword copy ("Dynamic…", "drive innovation"), wrong title vs. site ("Design Technologist"), stale "over 8 years" (≈10). clarify.
- [P2] Skills mislabeled (Next.js/Tailwind/Node as "Programming Languages"), inconsistent casing (python, Github, FIGMA), unlabeled colored SVG logos sitting above baseline. clarify + typeset.
- [P2] No site character or skim structure, no link to work, title/meta fall back to defaults. layout + typeset.
