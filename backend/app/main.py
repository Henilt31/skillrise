import json
import os
from datetime import date, timedelta, datetime
from typing import Optional, List

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func

from . import models, schemas
from .database import Base, engine, get_db, SessionLocal
from .parser import parse_pack, generate_quiz_questions, content_hash

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Skillrise API", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PACKS_DIR = os.path.join(os.path.dirname(__file__), "packs")
app.mount("/packs", StaticFiles(directory=PACKS_DIR), name="packs")


# ---------------------------------------------------------------------------
# Pack discovery & seeding - this is the entire "add a new repo" surface.
# Nothing below this block, or anywhere else in the backend, knows what a
# "system design" or "coding interview" topic even is.
# ---------------------------------------------------------------------------

def discover_manifests():
    manifests = []
    if not os.path.isdir(PACKS_DIR):
        return manifests
    for slug in sorted(os.listdir(PACKS_DIR)):
        manifest_path = os.path.join(PACKS_DIR, slug, "manifest.json")
        if os.path.isfile(manifest_path):
            with open(manifest_path, "r", encoding="utf-8") as f:
                manifest = json.load(f)
            manifest["_dir"] = os.path.join(PACKS_DIR, slug)
            manifests.append(manifest)
    return manifests


def _seed_or_sync_pack(db: Session, manifest: dict):
    content_path = os.path.join(manifest["_dir"], manifest["content_file"])
    with open(content_path, "r", encoding="utf-8") as f:
        content_text = f.read()
    new_hash = content_hash(content_text)

    pack = db.query(models.Pack).filter(models.Pack.slug == manifest["slug"]).first()
    if pack and pack.content_hash == new_hash:
        return  # unchanged, nothing to do

    parsed_topics = parse_pack(manifest, content_text)
    quiz_map = generate_quiz_questions(parsed_topics)

    if pack:
        db.query(models.Topic).filter(models.Topic.pack_id == pack.id).delete()
        db.flush()
    else:
        pack = models.Pack(
            slug=manifest["slug"], name=manifest["name"], description=manifest.get("description", ""),
            repo_name=manifest["repo_name"], repo_url=manifest["repo_url"],
            content_updated_at=manifest.get("content_updated_at", ""),
            accent_color=manifest.get("accent_color", "#5b8cff"),
        )
        db.add(pack)
        db.flush()

    pack.name = manifest["name"]
    pack.description = manifest.get("description", "")
    pack.repo_name = manifest["repo_name"]
    pack.repo_url = manifest["repo_url"]
    pack.content_updated_at = manifest.get("content_updated_at", "")
    pack.accent_color = manifest.get("accent_color", "#5b8cff")
    pack.content_hash = new_hash
    pack.seeded_at = datetime.utcnow()

    for t in parsed_topics:
        topic = models.Topic(
            pack_id=pack.id, slug=t["slug"], title=t["title"], category=t["category"],
            level=t["level"], summary=t["summary"], content_md=t["content_md"],
            order=t["order"], reading_time_minutes=t["reading_time_minutes"], video_id=t.get("video_id"),
        )
        db.add(topic)
        db.flush()

        for i, c in enumerate(t["concepts"]):
            db.add(models.Concept(topic_id=topic.id, heading=c["heading"], content_md=c["content_md"], order=i))

        for q in quiz_map.get(t["slug"], []):
            db.add(models.QuizQuestion(
                topic_id=topic.id, qtype=q["type"], question=q["question"],
                choices_json=json.dumps(q["choices"]), correct_index=q["correct_index"],
            ))

        db.add(models.Progress(topic_id=topic.id, status="not_started"))

    db.commit()


def seed_all_packs():
    db = SessionLocal()
    try:
        for manifest in discover_manifests():
            _seed_or_sync_pack(db, manifest)

        if not _get_setting(db, "active_pack", None):
            preferred = db.query(models.Pack).filter(models.Pack.slug == "system-design-primer").first()
            first_pack = preferred or db.query(models.Pack).order_by(models.Pack.id).first()
            if first_pack:
                _set_setting(db, "active_pack", first_pack.slug)

        if not _get_setting(db, "weekly_goal", None):
            _set_setting(db, "weekly_goal", "5")
    finally:
        db.close()


def _get_setting(db: Session, key: str, default):
    row = db.query(models.Settings).filter(models.Settings.key == key).first()
    return row.value if row else default


def _set_setting(db: Session, key: str, value: str):
    row = db.query(models.Settings).filter(models.Settings.key == key).first()
    if row:
        row.value = value
    else:
        db.add(models.Settings(key=key, value=value))
    db.commit()


seed_all_packs()


def _active_pack(db: Session, pack_slug: Optional[str] = None) -> models.Pack:
    slug = pack_slug or _get_setting(db, "active_pack", None)
    pack = db.query(models.Pack).filter(models.Pack.slug == slug).first() if slug else None
    if not pack:
        pack = db.query(models.Pack).order_by(models.Pack.id).first()
    if not pack:
        raise HTTPException(status_code=500, detail="No content packs installed.")
    return pack


def _quiz_count(db: Session, topic_id: int) -> int:
    return db.query(models.QuizQuestion).filter(models.QuizQuestion.topic_id == topic_id).count()


def _topic_to_list_item(db: Session, t: models.Topic) -> dict:
    return {
        "slug": t.slug,
        "title": t.title,
        "category": t.category,
        "level": t.level,
        "summary": t.summary,
        "status": t.progress.status if t.progress else "not_started",
        "bookmarked": t.bookmark is not None,
        "reading_time_minutes": t.reading_time_minutes,
        "quiz_count": _quiz_count(db, t.id),
        "concepts_count": len(t.concepts),
    }


def _log_activity(db: Session):
    today = date.today()
    if not db.query(models.ActivityLog).filter(models.ActivityLog.activity_date == today).first():
        db.add(models.ActivityLog(activity_date=today))
        db.commit()


def _compute_streaks(db: Session):
    dates = sorted(row.activity_date for row in db.query(models.ActivityLog).all())
    if not dates:
        return 0, 0
    date_set = set(dates)
    best = run = 1
    for i in range(1, len(dates)):
        run = run + 1 if (dates[i] - dates[i - 1]).days == 1 else 1
        best = max(best, run)
    current = 0
    cursor = date.today()
    if cursor not in date_set:
        cursor -= timedelta(days=1)
    while cursor in date_set:
        current += 1
        cursor -= timedelta(days=1)
    return current, best


# ---------------------------------------------------------------------------
# Pack endpoints
# ---------------------------------------------------------------------------

@app.get("/api/packs")
def list_packs(db: Session = Depends(get_db)):
    active = _active_pack(db)
    packs = db.query(models.Pack).order_by(models.Pack.id).all()
    out = []
    for p in packs:
        total = db.query(models.Topic).filter(models.Topic.pack_id == p.id).count()
        mastered = (
            db.query(models.Progress).join(models.Topic)
            .filter(models.Topic.pack_id == p.id, models.Progress.status == "mastered").count()
        )
        out.append({
            "slug": p.slug, "name": p.name, "description": p.description,
            "content_updated_at": p.content_updated_at, "accent_color": p.accent_color,
            "topics_total": total, "topics_mastered": mastered, "is_active": p.slug == active.slug,
        })
    return out


@app.get("/api/packs/active")
def get_active_pack(db: Session = Depends(get_db)):
    p = _active_pack(db)
    return {"slug": p.slug, "name": p.name, "description": p.description,
            "accent_color": p.accent_color, "content_updated_at": p.content_updated_at}


@app.post("/api/packs/{slug}/activate")
def activate_pack(slug: str, db: Session = Depends(get_db)):
    pack = db.query(models.Pack).filter(models.Pack.slug == slug).first()
    if not pack:
        raise HTTPException(status_code=404, detail="Pack not found")
    _set_setting(db, "active_pack", slug)
    return {"active_pack": slug}


@app.post("/api/packs/{slug}/sync")
def sync_pack(slug: str, db: Session = Depends(get_db)):
    manifests = {m["slug"]: m for m in discover_manifests()}
    if slug not in manifests:
        raise HTTPException(status_code=404, detail="No manifest found for this pack on disk")
    _seed_or_sync_pack(db, manifests[slug])
    return {"synced": slug}


# ---------------------------------------------------------------------------
# Topic / category / stats endpoints - all scoped to a pack (defaults to active)
# ---------------------------------------------------------------------------

@app.get("/api/categories", response_model=List[schemas.CategoryOut])
def get_categories(pack: Optional[str] = None, db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    rows = (
        db.query(models.Topic.category, func.count(models.Topic.id))
        .filter(models.Topic.pack_id == p.id)
        .group_by(models.Topic.category).all()
    )
    result = []
    for category, total in rows:
        base_q = db.query(models.Topic).filter(models.Topic.pack_id == p.id, models.Topic.category == category)
        mastered = base_q.join(models.Progress).filter(models.Progress.status == "mastered").count()
        learning = base_q.join(models.Progress).filter(models.Progress.status == "learning").count()
        basics = base_q.filter(models.Topic.level == "BASICS").count()
        intermediate = base_q.filter(models.Topic.level == "INTERMEDIATE").count()
        advanced = base_q.filter(models.Topic.level == "ADVANCED").count()
        result.append({
            "name": category, "total": total, "mastered": mastered, "learning": learning,
            "basics": basics, "intermediate": intermediate, "advanced": advanced,
        })
    return sorted(result, key=lambda r: -r["total"])


@app.get("/api/topics", response_model=List[schemas.TopicListItem])
def list_topics(category: Optional[str] = None, search: Optional[str] = None, pack: Optional[str] = None,
                 db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    q = db.query(models.Topic).filter(models.Topic.pack_id == p.id)
    if category and category.lower() != "all":
        q = q.filter(models.Topic.category == category)
    if search:
        like = f"%{search}%"
        q = q.filter(models.Topic.title.ilike(like) | models.Topic.summary.ilike(like))
    topics = q.order_by(models.Topic.order).all()
    return [_topic_to_list_item(db, t) for t in topics]


@app.get("/api/topics/{slug}", response_model=schemas.TopicDetail)
def get_topic(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    pack = db.query(models.Pack).filter(models.Pack.id == t.pack_id).first()

    item = _topic_to_list_item(db, t)
    item["content_md"] = t.content_md
    item["video_id"] = t.video_id
    item["concepts"] = [{"heading": c.heading, "content_md": c.content_md} for c in sorted(t.concepts, key=lambda c: c.order)]

    same_cat = (
        db.query(models.Topic)
        .filter(models.Topic.pack_id == t.pack_id, models.Topic.category == t.category, models.Topic.id != t.id)
        .order_by(models.Topic.order).limit(4).all()
    )
    item["related"] = [{"slug": r.slug, "title": r.title, "category": r.category, "level": r.level} for r in same_cat]

    all_ordered = db.query(models.Topic).filter(models.Topic.pack_id == t.pack_id).order_by(models.Topic.order).all()
    idx = next((i for i, x in enumerate(all_ordered) if x.id == t.id), None)
    item["prev"] = None
    item["next"] = None
    if idx is not None:
        if idx > 0:
            pv = all_ordered[idx - 1]
            item["prev"] = {"slug": pv.slug, "title": pv.title, "category": pv.category, "level": pv.level}
        if idx < len(all_ordered) - 1:
            nx = all_ordered[idx + 1]
            item["next"] = {"slug": nx.slug, "title": nx.title, "category": nx.category, "level": nx.level}

    item["source_updated_at"] = pack.content_updated_at
    return item


@app.post("/api/progress/{slug}")
def set_progress(slug: str, body: schemas.ProgressUpdate, db: Session = Depends(get_db)):
    if body.status not in ("not_started", "learning", "mastered"):
        raise HTTPException(status_code=400, detail="Invalid status")
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    if not t.progress:
        t.progress = models.Progress(topic_id=t.id, status=body.status)
        db.add(t.progress)
    else:
        t.progress.status = body.status
    db.commit()
    _log_activity(db)
    return {"slug": slug, "status": body.status}


@app.post("/api/bookmarks/{slug}")
def toggle_bookmark(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    if t.bookmark:
        db.delete(t.bookmark)
        db.commit()
        return {"slug": slug, "bookmarked": False}
    db.add(models.Bookmark(topic_id=t.id))
    db.commit()
    return {"slug": slug, "bookmarked": True}


@app.get("/api/bookmarks", response_model=List[schemas.TopicListItem])
def list_bookmarks(pack: Optional[str] = None, db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    topics = (
        db.query(models.Topic).join(models.Bookmark)
        .filter(models.Topic.pack_id == p.id).order_by(models.Topic.order).all()
    )
    return [_topic_to_list_item(db, t) for t in topics]


@app.get("/api/quiz/{slug}", response_model=List[schemas.QuizQuestionOut])
def get_quiz(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    return [{"id": q.id, "qtype": q.qtype, "question": q.question, "choices": json.loads(q.choices_json)}
            for q in t.quiz_questions]


@app.post("/api/quiz/{slug}/submit", response_model=schemas.QuizResult)
def submit_quiz(slug: str, body: schemas.QuizSubmitIn, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    details = []
    correct_count = 0
    for q in t.quiz_questions:
        chosen = body.answers.get(str(q.id))
        is_correct = chosen is not None and int(chosen) == q.correct_index
        if is_correct:
            correct_count += 1
        details.append({"id": q.id, "question": q.question, "correct_index": q.correct_index,
                         "chosen": chosen, "is_correct": is_correct})
    total = len(t.quiz_questions)
    score_pct = round((correct_count / total) * 100, 1) if total else 0.0
    _log_activity(db)
    db.add(models.QuizAttempt(topic_id=t.id, total=total, correct=correct_count, score_pct=int(score_pct)))
    if total and score_pct >= 80:
        if not t.progress:
            t.progress = models.Progress(topic_id=t.id, status="mastered")
            db.add(t.progress)
        else:
            t.progress.status = "mastered"
    db.commit()
    return {"total": total, "correct": correct_count, "score_pct": score_pct, "details": details}


@app.get("/api/quiz/{slug}/attempts", response_model=List[schemas.QuizAttemptOut])
def quiz_attempts(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    attempts = (
        db.query(models.QuizAttempt).filter(models.QuizAttempt.topic_id == t.id)
        .order_by(models.QuizAttempt.created_at.desc()).limit(10).all()
    )
    return [{"id": a.id, "total": a.total, "correct": a.correct, "score_pct": a.score_pct,
             "created_at": a.created_at.isoformat()} for a in attempts]


@app.get("/api/notes/{slug}", response_model=schemas.NoteOut)
def get_note(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    note = db.query(models.Note).filter(models.Note.topic_id == t.id).first()
    if not note:
        return {"content_md": "", "updated_at": None}
    return {"content_md": note.content_md, "updated_at": note.updated_at.isoformat()}


@app.put("/api/notes/{slug}", response_model=schemas.NoteOut)
def update_note(slug: str, body: schemas.NoteUpdate, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    note = db.query(models.Note).filter(models.Note.topic_id == t.id).first()
    if not note:
        note = models.Note(topic_id=t.id, content_md=body.content_md)
        db.add(note)
    else:
        note.content_md = body.content_md
    db.commit()
    db.refresh(note)
    return {"content_md": note.content_md, "updated_at": note.updated_at.isoformat()}


@app.post("/api/view/{slug}")
def log_view(slug: str, db: Session = Depends(get_db)):
    t = db.query(models.Topic).filter(models.Topic.slug == slug).first()
    if not t:
        raise HTTPException(status_code=404, detail="Topic not found")
    db.add(models.ViewLog(topic_id=t.id))
    db.commit()
    return {"ok": True}


@app.get("/api/recent", response_model=List[schemas.TopicListItem])
def recent_topics(pack: Optional[str] = None, db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    subq = (
        db.query(models.ViewLog.topic_id, func.max(models.ViewLog.viewed_at).label("last_viewed"))
        .join(models.Topic, models.Topic.id == models.ViewLog.topic_id)
        .filter(models.Topic.pack_id == p.id)
        .group_by(models.ViewLog.topic_id)
        .order_by(func.max(models.ViewLog.viewed_at).desc())
        .limit(6).all()
    )
    topic_ids = [row.topic_id for row in subq]
    topics_by_id = {t.id: t for t in db.query(models.Topic).filter(models.Topic.id.in_(topic_ids)).all()}
    ordered = [topics_by_id[tid] for tid in topic_ids if tid in topics_by_id]
    return [_topic_to_list_item(db, t) for t in ordered]


@app.get("/api/continue-learning", response_model=List[schemas.TopicListItem])
def continue_learning(pack: Optional[str] = None, db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    topics = (
        db.query(models.Topic).join(models.Progress)
        .filter(models.Topic.pack_id == p.id, models.Progress.status == "learning")
        .order_by(models.Progress.updated_at.desc()).limit(6).all()
    )
    return [_topic_to_list_item(db, t) for t in topics]


@app.get("/api/stats", response_model=schemas.StatsOut)
def get_stats(pack: Optional[str] = None, db: Session = Depends(get_db)):
    p = _active_pack(db, pack)
    total = db.query(models.Topic).filter(models.Topic.pack_id == p.id).count()
    mastered = (
        db.query(models.Progress).join(models.Topic)
        .filter(models.Topic.pack_id == p.id, models.Progress.status == "mastered").count()
    )
    learning = (
        db.query(models.Progress).join(models.Topic)
        .filter(models.Topic.pack_id == p.id, models.Progress.status == "learning").count()
    )
    percent = round((mastered / total) * 100, 1) if total else 0.0
    current, best = _compute_streaks(db)
    weekly_goal = int(_get_setting(db, "weekly_goal", "5"))
    week_ago = datetime.utcnow() - timedelta(days=7)
    mastered_this_week = (
        db.query(models.Progress).join(models.Topic)
        .filter(models.Topic.pack_id == p.id, models.Progress.status == "mastered", models.Progress.updated_at >= week_ago)
        .count()
    )
    return {
        "mastered": mastered, "learning": learning, "total": total, "percent_complete": percent,
        "current_streak": current, "best_streak": best,
        "weekly_goal": weekly_goal, "mastered_this_week": mastered_this_week,
    }


@app.get("/api/settings")
def get_settings(db: Session = Depends(get_db)):
    return {"weekly_goal": int(_get_setting(db, "weekly_goal", "5"))}


@app.put("/api/settings")
def update_settings(body: schemas.SettingsUpdate, db: Session = Depends(get_db)):
    if body.weekly_goal is not None:
        _set_setting(db, "weekly_goal", str(body.weekly_goal))
    return {"weekly_goal": int(_get_setting(db, "weekly_goal", "5"))}


@app.get("/api/repo-info")
def repo_info(db: Session = Depends(get_db)):
    from .database import DB_PATH
    p = _active_pack(db)
    total_topics = db.query(models.Topic).filter(models.Topic.pack_id == p.id).count()
    db_size_kb = round(os.path.getsize(DB_PATH) / 1024, 1) if os.path.exists(DB_PATH) else 0
    return {
        "content_updated_at": p.content_updated_at,
        "seeded_at": p.seeded_at.isoformat() if p.seeded_at else "", "topics_parsed": total_topics,
        "db_size_kb": db_size_kb,
    }


@app.get("/api/health")
def health():
    return {"status": "ok"}
