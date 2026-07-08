from pydantic import BaseModel
from typing import List, Optional


class ConceptOut(BaseModel):
    heading: str
    content_md: str

    class Config:
        from_attributes = True


class TopicListItem(BaseModel):
    slug: str
    title: str
    category: str
    level: str
    summary: str
    status: str
    bookmarked: bool
    reading_time_minutes: int
    quiz_count: int
    concepts_count: int

    class Config:
        from_attributes = True


class RelatedTopic(BaseModel):
    slug: str
    title: str
    category: str
    level: str


class TopicDetail(TopicListItem):
    content_md: str
    concepts: List[ConceptOut]
    related: List[RelatedTopic]
    prev: Optional[RelatedTopic] = None
    next: Optional[RelatedTopic] = None
    source_updated_at: str
    video_id: Optional[str] = None

    class Config:
        from_attributes = True


class CategoryOut(BaseModel):
    name: str
    total: int
    mastered: int
    learning: int
    basics: int
    intermediate: int
    advanced: int


class ProgressUpdate(BaseModel):
    status: str  # not_started | learning | mastered


class QuizQuestionOut(BaseModel):
    id: int
    qtype: str
    question: str
    choices: List[str]


class QuizSubmitIn(BaseModel):
    answers: dict  # {question_id(str): choice_index(int)}


class QuizResult(BaseModel):
    total: int
    correct: int
    score_pct: float
    details: List[dict]


class QuizAttemptOut(BaseModel):
    id: int
    total: int
    correct: int
    score_pct: int
    created_at: str


class StatsOut(BaseModel):
    mastered: int
    learning: int
    total: int
    percent_complete: float
    current_streak: int
    best_streak: int
    weekly_goal: int
    mastered_this_week: int


class NoteOut(BaseModel):
    content_md: str
    updated_at: Optional[str] = None


class NoteUpdate(BaseModel):
    content_md: str


class SettingsUpdate(BaseModel):
    weekly_goal: Optional[int] = None
