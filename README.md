# CareerLens — AI Resume Analyzer & Job Matcher

A privacy-first, browser-based resume intelligence portfolio project. Analyze your resume against a job description, inspect evidence and make honest improvements.

## Features
- Resume intake by paste, TXT, Markdown, DOCX and text-based PDF (up to 8 MB; PDF text extraction uses locally served PDF.js).
- A transparent NLP engine: 94 normalized skill concepts, synonyms, requirement weights, learning and negation handling, skill gaps, lexical TF-IDF cosine similarity, and concept-vector similarity.
- Eight ATS readability checks, explainable scores and actionable recommendations with no invented experience.
- 36 synthetic benchmark cases covering 12 roles, three alignment levels, expected skill labels and pass/fail comparisons. Search/filter cases; load any into the analyzer.
- JSON and spreadsheet-safe CSV reports. All candidate text stays in the tab; no external LLM, API key or server processing.
- Responsive interface, built for static CDN hosting, without a server cold start.

## Run and test
Open index.html for text and DOCX exercises. For PDF support and a deployment-equivalent build:
```sh
node test.cjs
bash build.sh
python3 -m http.server 8000 --directory dist
```
Open http://localhost:8000. Node.js 22 is recommended. Build-time PDF.js download is pinned; no runtime external API dependencies.

## Evaluation and release
53 local checks (36 authored fixture regressions and 17 edge checks). GitHub Actions runs the engine tests, build and responsive Chromium tests. Render static deployment: build command `bash build.sh`, publish directory `dist`. The release.json endpoint records the deployed commit.

## Limitations
This is a deterministic NLP and concept-based matching demo, not a generative LLM, pretrained embedding model or actual ATS vendor. Heuristic scores are not hiring probabilities, job guarantees or validated real-world accuracy. The fixture suite is synthetic. Scanned image-only PDFs require OCR outside this tool; complex PDF/DOCX layouts can affect extracted text. For candidate self-review, not automated hiring decisions. Do not add qualifications you do not possess.
