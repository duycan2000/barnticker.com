# BarnTicker content agent team

Tạo và kiểm tra trang nội dung (guide, blog, trang tin cậy) và SEO cho trang dữ liệu.
Content pages: guides, blog lists, trust pages. Data pages are built by the Worker from USDA reports and only get keyword fixes.

## Roles and loop

1. **Writer** (`writer.md`) writes one page as a JSON spec in `src/content/<name>.json`, using only facts from cited sources and `{{tokens}}` for live USDA numbers.
2. **Reviewer** (`reviewer.md`) renders the page, runs `scripts/rankmath_check.py`, reads it for human writing and usefulness, and returns PASS or a numbered fix list.
3. If FAIL, the fix list goes back to the Writer (same agent or a new one given the spec + list). Max 3 rounds.
4. **Re-checker** (`rechecker.md`) is a fresh agent that never saw the drafts. It re-runs every check and spot-checks facts against the sources. Only its PASS ships.

The coordinator (main session) runs the loop with the Agent tool, commits, pushes, and reports. Workers never post to the user and never push.

## Pass bar
- Rank Math score ≥ 80 from `scripts/rankmath_check.py` (approximation of Rank Math's 100-point test; title power/sentiment/number tests are optional).
- Content length: article ≥ 1500 words, list/data ≥ 600, trust ≥ 400.
- No leaks (`{{`, placeholders, `[Author name]`, undefined, null, NaN).
- No AI tells (list in the checker), no filler intro, no invented facts, people, emails or claims.
- Every number either a `{{token}}` from D1 or a cited source in `sources`.
- At least 3 relevant licensed images (slugs from `src/images-data.js`), focus keyword in one alt.
- At least one dofollow external link to a primary source, ≥ 3 internal links that exist.

## Files
- `spec-format.md` — JSON spec fields.
- `tokens.md` — live numbers available as `{{token}}`.
- `writer.md`, `reviewer.md`, `rechecker.md` — role prompts.
- `data-snapshot.json` — counts for local preview.

## Commands
```
node scripts/content-preview.mjs            # renders all specs to /tmp/barnticker-preview/
node scripts/content-preview.mjs --tokens   # prints token values from the snapshot
python3 -I scripts/rankmath_check.py /tmp/barnticker-preview/<file>.html "<focus keyword>" --type article|list|trust|data
```
