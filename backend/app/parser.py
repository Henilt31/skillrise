"""
Generic markdown -> topics/concepts/quiz parser.

This file has ZERO knowledge of any specific repository. Everything that
varies between content packs (which headings to skip, how to categorize them,
where images live) comes from that pack's manifest.json. Adding a new pack
means adding a new manifest + content file under app/packs/<slug>/ -
no changes to this file, main.py, or the frontend.
"""
import re
import json
import random
import hashlib


def _clean_line(line: str) -> str:
    if re.match(r"^\s*<", line):  # raw HTML tag lines (images, <p>, <br/>, etc.)
        return ""
    line = re.sub(r"!\[.*?\]\(.*?\)", "", line)  # strip markdown images
    line = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", line)  # unlink markdown links, keep text
    line = re.sub(r"<[^>]+>", "", line)  # strip any inline HTML tags
    line = re.sub(r"[*_`#>]", "", line).strip()
    line = re.sub(r"^[-•]\s*", "", line).strip()
    return line


def _extract_facts(body_lines, max_facts=4):
    """
    Pulls up to `max_facts` distinct, real sentences out of a block of markdown
    (not just the first one), so longer sections yield more quiz material
    instead of being capped at a single question. Never invents text - every
    fact returned is a substring that already existed in the source.
    """
    skip_prefixes = ("Source", "View exercise", "View solution", "|", "---")
    facts = []
    seen = set()
    for line in body_lines:
        if re.match(r"^\s*#{1,6}\s", line):
            continue
        cleaned = _clean_line(line)
        if not cleaned or len(cleaned) <= 15 or cleaned.startswith(skip_prefixes):
            continue
        # A bullet or paragraph line can itself contain multiple sentences.
        for piece in re.split(r"(?<=[.!?])\s+", cleaned):
            piece = piece.strip()
            if len(piece) <= 20 or len(piece) > 260:
                continue
            key = piece.lower()
            if key in seen:
                continue
            seen.add(key)
            facts.append(piece)
            if len(facts) >= max_facts:
                return facts
    return facts


def _question_budget(reading_time_minutes: int) -> int:
    """Longer topics get more questions. ~1.5 questions per minute of reading,
    floor of 4, ceiling of 20, so a 2-minute topic still gets a real quiz and
    a 20-minute topic doesn't turn into an exam."""
    return max(4, min(20, round(reading_time_minutes * 1.5)))


def _first_summary_sentence(body_lines):
    skip_prefixes = ("Source", "View exercise", "View solution", "|", "---")
    for line in body_lines:
        if re.match(r"^\s*#{1,6}\s", line):  # skip markdown headings entirely
            continue
        cleaned = _clean_line(line)
        if cleaned and len(cleaned) > 15 and not cleaned.startswith(skip_prefixes):
            return (cleaned[:220] + "...") if len(cleaned) > 220 else cleaned
    return "No summary available."


def _guess_category(title: str, category_keywords: dict, default_category: str):
    lower = title.lower()
    for category, keywords in category_keywords.items():
        if any(kw in lower for kw in keywords):
            return category
    return default_category


def _rewrite_image_paths(text: str, pack_slug: str, images_dir) -> str:
    """Rewrites relative image references (e.g. `images/x.png`) to the
    backend's static route for this pack. Absolute URLs (http://...) are
    left untouched - many repos reference images from a CDN instead of a
    local folder, which is why this is a no-op for packs with no images_dir."""
    if not images_dir:
        return text
    prefix = f"/packs/{pack_slug}/{images_dir}/"
    text = re.sub(rf"(!\[[^\]]*\]\(){re.escape(images_dir)}/", rf"\1{prefix}", text)
    text = re.sub(rf'(<img[^>]+src=["\']){re.escape(images_dir)}/', rf"\1{prefix}", text)
    return text


def reading_time_minutes(markdown_text: str) -> int:
    words = len(re.findall(r"\S+", markdown_text))
    return max(1, round(words / 200))


def content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def parse_pack(manifest: dict, content_text: str):
    """
    Parses one pack's content file into topics (## sections) each containing
    concepts (### subsections), using ONLY the rules supplied in `manifest`.
    """
    pack_slug = manifest["slug"]
    skip_sections = set(manifest.get("skip_sections", []))
    category_map = manifest.get("category_map", {})
    category_keywords = manifest.get("category_keywords", {})
    default_category = manifest.get("default_category", "General")
    images_dir = manifest.get("images_dir")
    category_videos = manifest.get("category_videos", {})

    lines = content_text.split("\n")

    sections = []
    current_title = None
    current_body = []
    for line in lines:
        m2 = re.match(r"^## (.+)$", line)
        if m2:
            if current_title is not None:
                sections.append((current_title.strip(), current_body))
            current_title = m2.group(1).strip()
            current_body = []
        else:
            if current_title is not None:
                current_body.append(line)
    if current_title is not None:
        sections.append((current_title.strip(), current_body))

    topics = []
    order = 0
    for title, body in sections:
        if title in skip_sections:
            continue

        if title in category_map:
            category, level = category_map[title]
        else:
            category = _guess_category(title, category_keywords, default_category)
            level = "INTERMEDIATE"

        concepts = []
        concept_title = None
        concept_body = []
        preamble = []
        for line in body:
            m3 = re.match(r"^### (.+)$", line)
            if m3:
                if concept_title is not None:
                    concepts.append((concept_title.strip(), concept_body))
                elif any(_clean_line(l) for l in concept_body):
                    preamble = concept_body
                concept_title = m3.group(1).strip()
                concept_body = []
            else:
                concept_body.append(line)
        if concept_title is not None:
            concepts.append((concept_title.strip(), concept_body))
        elif not concepts:
            preamble = concept_body

        content_md = _rewrite_image_paths("\n".join(body).strip(), pack_slug, images_dir)
        summary_source = preamble if preamble else body
        summary = _first_summary_sentence(summary_source)

        slug = f"{pack_slug}-" + re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")

        topics.append({
            "slug": slug,
            "title": title,
            "category": category,
            "level": level,
            "summary": summary,
            "content_md": content_md,
            "order": order,
            "reading_time_minutes": reading_time_minutes(content_md),
            "video_id": category_videos.get(category),
            "concepts": [
                {
                    "heading": c_title,
                    "content_md": _rewrite_image_paths("\n".join(c_body).strip(), pack_slug, images_dir),
                }
                for c_title, c_body in concepts
                if c_title.lower() not in ("source(s) and further reading",)
            ],
        })
        order += 1

    return topics


def generate_quiz_questions(all_topics):
    """
    Builds real quiz questions from parsed concepts - a mix of multiple-choice
    and true/false, both derived entirely from the source text (no invented facts).
    Question count scales with how much content a topic actually has, instead
    of capping at one question per concept regardless of length.

    MCQ: question = "Which statement is true about: <concept heading>?"
         correct answer = a real fact from that concept,
         distractors = facts from other concepts (same topic first, then global pool).

    True/False: half pair a heading with one of its own real facts (True), half
         pair a heading with a real fact from a different, unrelated concept
         (False - true elsewhere, but not a description of this heading).
         Never a fabricated/nonsense statement.
    """
    # Global pool of (topic_slug, fact) across every pack topic, for distractors
    # and for false statements when a topic runs out of its own material.
    global_pool = []
    topic_facts = {}
    for t in all_topics:
        facts_for_topic = []
        for c in t["concepts"]:
            facts = _extract_facts(c["content_md"].split("\n"), max_facts=4)
            for f in facts:
                facts_for_topic.append((c["heading"], f))
                global_pool.append((t["slug"], f))
        if not facts_for_topic and t["summary"] != "No summary available.":
            facts_for_topic.append((t["title"], t["summary"]))
        topic_facts[t["slug"]] = facts_for_topic

    questions_by_slug = {}
    for t in all_topics:
        facts_for_topic = topic_facts[t["slug"]]
        budget = _question_budget(t["reading_time_minutes"])

        mcqs = []
        for heading, fact in facts_for_topic:
            distractor_pool = [f for h2, f in facts_for_topic if f != fact]
            distractor_pool += [f for slug2, f in global_pool if f != fact and slug2 != t["slug"]]
            random.shuffle(distractor_pool)
            distractors = distractor_pool[:3]
            if len(distractors) < 3:
                continue
            choices = distractors + [fact]
            random.shuffle(choices)
            mcqs.append({
                "type": "mcq",
                "question": f"Which statement is true about \"{heading}\"?",
                "choices": choices,
                "correct_index": choices.index(fact),
            })

        tf_questions = []
        other_pool = [f for slug2, f in global_pool if slug2 != t["slug"]]
        for i, (heading, fact) in enumerate(facts_for_topic):
            if i % 2 == 0:
                tf_questions.append({
                    "type": "true_false",
                    "question": f"True or False: \"{heading}\" — {fact}",
                    "choices": ["True", "False"],
                    "correct_index": 0,
                })
            elif other_pool:
                false_statement = random.choice(other_pool)
                tf_questions.append({
                    "type": "true_false",
                    "question": f"True or False: \"{heading}\" — {false_statement}",
                    "choices": ["True", "False"],
                    "correct_index": 1,
                })

        random.shuffle(mcqs)
        random.shuffle(tf_questions)
        # Aim for roughly 60% MCQ / 40% true-false, scaled to the topic's budget,
        # capped by how much real material actually exists.
        mcq_target = max(1, round(budget * 0.6))
        tf_target = budget - mcq_target
        combined = mcqs[:mcq_target] + tf_questions[:tf_target]
        # If one pool ran dry, top up from the other rather than under-filling.
        if len(combined) < budget:
            leftover_mcq = mcqs[mcq_target:]
            leftover_tf = tf_questions[tf_target:]
            combined += (leftover_mcq + leftover_tf)[: budget - len(combined)]
        random.shuffle(combined)

        questions_by_slug[t["slug"]] = combined[:budget]

    return questions_by_slug
