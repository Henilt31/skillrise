from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Date
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class Pack(Base):
    """
    A 'content pack' is one source repository parsed into the platform.
    system-design-primer is the first pack, not a special case - every pack
    (including it) is just a row in this table plus a manifest.json on disk.
    """
    __tablename__ = "packs"

    id = Column(Integer, primary_key=True)
    slug = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=False, default="")
    repo_name = Column(String, nullable=False)
    repo_url = Column(String, nullable=False)
    content_updated_at = Column(String, nullable=False, default="")
    accent_color = Column(String, nullable=False, default="#5b8cff")
    content_hash = Column(String, nullable=False, default="")  # for change detection on re-sync
    seeded_at = Column(DateTime, default=datetime.utcnow)

    topics = relationship("Topic", back_populates="pack", cascade="all, delete-orphan")


class Topic(Base):
    __tablename__ = "topics"

    id = Column(Integer, primary_key=True)
    pack_id = Column(Integer, ForeignKey("packs.id"), nullable=False)
    slug = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    category = Column(String, index=True, nullable=False)
    summary = Column(Text, nullable=False, default="")
    content_md = Column(Text, nullable=False, default="")
    level = Column(String, nullable=False, default="BASICS")  # BASICS / INTERMEDIATE / ADVANCED
    order = Column(Integer, default=0)
    reading_time_minutes = Column(Integer, default=1)
    video_id = Column(String, nullable=True)  # YouTube video ID, curated per category

    pack = relationship("Pack", back_populates="topics")
    concepts = relationship("Concept", back_populates="topic", cascade="all, delete-orphan")
    quiz_questions = relationship("QuizQuestion", back_populates="topic", cascade="all, delete-orphan")
    progress = relationship("Progress", back_populates="topic", uselist=False, cascade="all, delete-orphan")
    bookmark = relationship("Bookmark", back_populates="topic", uselist=False, cascade="all, delete-orphan")


class Concept(Base):
    __tablename__ = "concepts"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    heading = Column(String, nullable=False)
    content_md = Column(Text, nullable=False, default="")
    order = Column(Integer, default=0)

    topic = relationship("Topic", back_populates="concepts")


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    qtype = Column(String, nullable=False, default="mcq")  # mcq | true_false
    question = Column(Text, nullable=False)
    choices_json = Column(Text, nullable=False)  # JSON-encoded list[str]
    correct_index = Column(Integer, nullable=False)

    topic = relationship("Topic", back_populates="quiz_questions")


class Progress(Base):
    __tablename__ = "progress"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), unique=True, nullable=False)
    status = Column(String, nullable=False, default="not_started")  # not_started / learning / mastered
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    topic = relationship("Topic", back_populates="progress")


class Bookmark(Base):
    __tablename__ = "bookmarks"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    topic = relationship("Topic", back_populates="bookmark")


class ActivityLog(Base):
    __tablename__ = "activity_log"

    id = Column(Integer, primary_key=True)
    activity_date = Column(Date, unique=True, nullable=False)


class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), unique=True, nullable=False)
    content_md = Column(Text, nullable=False, default="")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    topic = relationship("Topic")


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    total = Column(Integer, nullable=False)
    correct = Column(Integer, nullable=False)
    score_pct = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    topic = relationship("Topic")


class ViewLog(Base):
    __tablename__ = "view_log"

    id = Column(Integer, primary_key=True)
    topic_id = Column(Integer, ForeignKey("topics.id"), nullable=False)
    viewed_at = Column(DateTime, default=datetime.utcnow)

    topic = relationship("Topic")


class Settings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True)
    key = Column(String, unique=True, nullable=False)
    value = Column(String, nullable=False)
