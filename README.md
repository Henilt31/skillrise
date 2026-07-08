# Skillrise

A premium, local-first learning platform that parses GitHub documentation
repositories into structured, quizzable content — with videos playing inline,
external resources opening in an in-app viewer, and richer, longer quizzes
that scale with how much content a topic actually has.

Ships with two real content packs out of the box: **System Design Mastery**
(22 topics) and **Coding Interview Prep** (35 topics).

## What changed in this pass

**Everything opens inside the platform, not on another site/tab**
- Every link inside a topic's content is intercepted and opens in an in-app
  `ResourceViewer` modal (iframe), instead of navigating away.
- YouTube/Vimeo links are auto-detected and embedded as a real video player.
  Direct `.pdf` links render in the same in-app viewer.
- Honest caveat: some external sites set `X-Frame-Options`/CSP headers that
  block being embedded in *any* other site - that's the site's own security
  policy, not something this app can override without running a server-side
  proxy (which raises its own scraping/ToS problems). Where that happens, the
  viewer shows a small in-modal notice with an explicit opt-in "open anyway"
  link, rather than silently failing or auto-redirecting you away.

**Curated videos, verified real - not guessed**
- Each topic can carry a `video_id` (a real YouTube video), embedded directly
  on the topic page. These were found via web search and checked, not
  recalled from memory and typed in - a hallucinated video ID is a broken
  link, and that's worse than no video.
- Coverage is currently per-category rather than per-topic (curating 57
  individual verified videos in one pass wasn't realistic to do honestly).
  Categories without a confirmed good match simply have no video yet rather
  than a mismatched or fabricated one - see `category_videos` in each pack's
  `manifest.json` for exactly what's covered.

**Quizzes now scale with content length**
- Old behavior: effectively one question per topic regardless of how long it was.
- New behavior: `_question_budget()` in `parser.py` targets ~1.5 questions per
  minute of reading time (floor 4, ceiling 20), and facts are now pulled from
  *every* real sentence in a concept (not just the first), so a 12-minute
  topic like "Database" generates 18 questions instead of 1-2, while a short
  topic still gets a real quiz instead of nothing.
- Example from this build: System Design Mastery went from ~22 questions
  total across all topics to **109**.

**No repository/GitHub attribution anywhere in the UI**
- Pack names, descriptions, "View on GitHub" links, and repo badges are gone
  from every page. The manifest still privately tracks `repo_name`/`repo_url`
  for the backend's own bookkeeping, but none of the public API responses or
  UI include them anymore (verified via a live check that pack/topic JSON
  contains no `github.com` or repo fields).
- Pack display names were renamed away from repo-slug-sounding names:
  "System Design Primer" → "System Design Mastery", "Coding Interview
  University" → "Coding Interview Prep".

**Rebranded and a real favicon**
- App name is now **Skillrise**, reflected in the sidebar, browser tab title,
  and API title.
- `frontend/public/favicon.svg` is an actual designed mark (gradient square,
  ascending bars), not a placeholder.

## Everything from before, unchanged

Pack architecture, notes, quiz attempt history, streaks, weekly goals,
bookmarks, related concepts, prev/next nav, ⌘K search, light/dark theme - all
still here and still per-pack scoped. See the "How a content pack works"
section below if you want to add a third pack.

## How a content pack works

```
backend/app/packs/<pack-slug>/
├── manifest.json     # name, category_map, skip_sections, images_dir, category_videos
└── content.md         # the source repo's markdown (images/ folder if it has local images)
```
`category_videos` is a simple `{ "Category Name": "youtubeVideoId" }` map -
add an entry once you've found and verified a real video for that category.

To add a third pack: drop a new folder with a manifest + content.md under
`app/packs/`, restart the backend (or call `POST /api/packs/{slug}/sync`).
No other file needs to change - same as before.

## Run it locally

### Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Run it with Docker
```bash
docker compose up --build
```
Backend: http://localhost:8000 · Frontend: http://localhost:3000

## Resetting your data

Delete `backend/data/app.db` and restart - packs re-seed from their manifests.

## What's still deferred (same honesty as before)

- Per-topic (not per-category) video curation - would need many more verified
  searches; the infrastructure is ready, the curation is partial.
- Fully automatic, zero-config categorization (still needs a manifest).
- Achievements, match/fill-blank quiz types, list virtualization, multi-user auth.
