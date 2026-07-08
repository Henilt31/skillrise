import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronRight, Bookmark, CheckCircle2, Clock, Calendar,
  ArrowLeft, ArrowRight, HelpCircle, StickyNote, PlayCircle,
} from "lucide-react";
import { marked } from "../markdown";
import { api } from "../api";
import { categoryColor, levelColor } from "../utils/category";
import ResourceViewer from "../components/ResourceViewer";

export default function TopicDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [error, setError] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [noteSaved, setNoteSaved] = useState(true);
  const [scrollPct, setScrollPct] = useState(0);
  const [viewerUrl, setViewerUrl] = useState(null);
  const saveTimer = useRef(null);
  const articleRef = useRef(null);

  useEffect(() => {
    setTopic(null);
    api.getTopic(slug).then(setTopic).catch((e) => setError(e.message));
    api.getNote(slug).then((n) => setNoteText(n.content_md)).catch(() => {});
    api.logView(slug).catch(() => {});
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    function onScroll() {
      const scrolled = window.scrollY;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(height > 0 ? Math.min(100, Math.round((scrolled / height) * 100)) : 0);
    }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const refreshTopic = useCallback(() => {
    api.getTopic(slug).then(setTopic);
  }, [slug]);

  async function updateStatus(status) {
    await api.setProgress(slug, status);
    refreshTopic();
  }

  async function toggleBookmark() {
    await api.toggleBookmark(slug);
    refreshTopic();
  }

  function handleNoteChange(value) {
    setNoteText(value);
    setNoteSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await api.updateNote(slug, value);
      setNoteSaved(true);
    }, 700);
  }

  // Every link inside article content opens in the in-platform viewer instead
  // of navigating away - in-page anchors (table of contents, footnotes) are
  // left alone since those aren't "leaving the platform" in the first place.
  function handleContentClick(e) {
    const link = e.target.closest("a");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    e.preventDefault();
    setViewerUrl(href);
  }

  if (error) {
    return (
      <div style={{ padding: 80, textAlign: "center" }}>
        <p>Couldn't load this topic.</p>
        <Link to="/" style={{ color: "var(--primary)" }}>&larr; back to dashboard</Link>
      </div>
    );
  }

  if (!topic) {
    return <div style={{ padding: 80, textAlign: "center", color: "var(--text-secondary)" }}>Loading…</div>;
  }

  const color = categoryColor(topic.category);
  const html = marked.parse(topic.content_md || "");

  return (
    <div>
      <div style={{ position: "sticky", top: 0, height: 3, background: "var(--border)", zIndex: 30 }}>
        <div style={{ height: "100%", width: `${scrollPct}%`, background: color, transition: "width 0.1s linear" }} />
      </div>

      <div style={{ display: "flex", maxWidth: 1240, margin: "0 auto", padding: "28px 32px 100px", gap: 40 }}>
        <article style={{ flex: 1, minWidth: 0, maxWidth: 760 }} ref={articleRef}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-faint)", marginBottom: 18 }}>
            <Link to="/" style={{ color: "var(--text-faint)" }}>Dashboard</Link>
            <ChevronRight size={13} />
            <Link to={`/category/${encodeURIComponent(topic.category)}`} style={{ color: "var(--text-faint)" }}>{topic.category}</Link>
            <ChevronRight size={13} />
            <span style={{ color: "var(--text-secondary)" }}>{topic.title}</span>
          </div>

          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color, background: `color-mix(in srgb, ${color} 14%, transparent)`, padding: "4px 10px", borderRadius: 999 }}>
                {topic.category}
              </span>
              <span style={{ fontSize: 11, fontWeight: 700, color: levelColor(topic.level), textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {topic.level}
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "var(--text-faint)" }}>
                <Clock size={12} /> {topic.reading_time_minutes} min read
              </span>
            </div>

            <h1 style={{ fontSize: 30, fontWeight: 700, margin: "0 0 10px", lineHeight: 1.2 }}>{topic.title}</h1>
            <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.6, maxWidth: 620, margin: "0 0 20px" }}>
              {topic.summary}
            </p>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 28 }}>
              <ActionButton active={topic.status === "learning"} activeColor="var(--warning)" onClick={() => updateStatus(topic.status === "learning" ? "not_started" : "learning")}>
                {topic.status === "learning" ? "✓ Learning" : "Mark learning"}
              </ActionButton>
              <ActionButton active={topic.status === "mastered"} activeColor="var(--success)" onClick={() => updateStatus(topic.status === "mastered" ? "not_started" : "mastered")}>
                <CheckCircle2 size={14} style={{ marginRight: 5 }} />
                {topic.status === "mastered" ? "Mastered" : "Mark mastered"}
              </ActionButton>
              <ActionButton active={topic.bookmarked} activeColor="var(--warning)" onClick={toggleBookmark}>
                <Bookmark size={14} style={{ marginRight: 5 }} fill={topic.bookmarked ? "currentColor" : "none"} />
                {topic.bookmarked ? "Bookmarked" : "Bookmark"}
              </ActionButton>
              <button
                onClick={() => navigate(`/quiz/${slug}`)}
                style={{ background: "var(--primary)", border: "none", borderRadius: "var(--radius-sm)", color: "#fff", padding: "8px 16px", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}
              >
                <HelpCircle size={14} /> Take quiz ({topic.quiz_count})
              </button>
            </div>
          </motion.div>

          {topic.video_id && (
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <PlayCircle size={15} color="var(--text-secondary)" />
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Watch</h3>
              </div>
              <div style={{ position: "relative", paddingTop: "56.25%", borderRadius: "var(--radius-lg)", overflow: "hidden", border: "1px solid var(--border)" }}>
                <iframe
                  src={`https://www.youtube.com/embed/${topic.video_id}`}
                  title={`Video for ${topic.title}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: "none" }}
                />
              </div>
            </div>
          )}

          <div className="detail-markdown" onClick={handleContentClick} dangerouslySetInnerHTML={{ __html: html }} />

          <div style={{ display: "flex", alignItems: "center", marginTop: 32, paddingTop: 20, borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-faint)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Calendar size={13} /> Last updated {topic.source_updated_at}
            </span>
          </div>

          <div style={{ marginTop: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <StickyNote size={15} color="var(--text-secondary)" />
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Your notes</h3>
              <span style={{ fontSize: 11.5, color: "var(--text-faint)", marginLeft: "auto" }}>
                {noteSaved ? "Saved" : "Saving…"}
              </span>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder="Jot down your own notes on this topic — saved automatically."
              rows={5}
              style={{
                width: "100%", background: "var(--card)", border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)", color: "var(--text-primary)", padding: 14,
                fontSize: 13.5, fontFamily: "inherit", resize: "vertical",
              }}
            />
          </div>

          {topic.related.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 12px" }}>Related concepts</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                {topic.related.map((r) => (
                  <Link
                    key={r.slug}
                    to={`/topic/${r.slug}`}
                    style={{
                      display: "block", padding: "12px 14px", background: "var(--card)",
                      border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: 13.5,
                    }}
                  >
                    {r.title}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 32 }}>
            {topic.prev ? (
              <Link to={`/topic/${topic.prev.slug}`} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "var(--text-secondary)" }}>
                <ArrowLeft size={15} /> {topic.prev.title}
              </Link>
            ) : <span />}
            {topic.next && (
              <Link to={`/topic/${topic.next.slug}`} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "var(--text-secondary)" }}>
                {topic.next.title} <ArrowRight size={15} />
              </Link>
            )}
          </div>
        </article>

        <TableOfContents contentEl={articleRef} html={html} color={color} />
      </div>

      <ResourceViewer url={viewerUrl} onClose={() => setViewerUrl(null)} />
    </div>
  );
}

function ActionButton({ children, active, activeColor, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", background: "var(--card)",
        border: `1px solid ${active ? activeColor : "var(--border)"}`,
        borderRadius: "var(--radius-sm)", color: active ? activeColor : "var(--text-secondary)",
        padding: "8px 14px", fontSize: 13, fontWeight: 500,
      }}
    >
      {children}
    </button>
  );
}

function TableOfContents({ html, color }) {
  const [headings, setHeadings] = useState([]);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    const container = document.createElement("div");
    container.innerHTML = html;
    const found = Array.from(container.querySelectorAll("h3")).map((h) => ({ id: h.id, text: h.textContent }));
    setHeadings(found);
  }, [html]);

  useEffect(() => {
    function onScroll() {
      const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean);
      let current = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top < 140) current = el.id;
      }
      setActiveId(current);
    }
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <aside style={{ width: 220, flexShrink: 0, display: "none" }} className="toc-sidebar">
      <div style={{ position: "sticky", top: 32 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: 12 }}>
          On this page
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, borderLeft: "2px solid var(--border)" }}>
          {headings.map((h) => (
            <a
              key={h.id}
              href={`#${h.id}`}
              style={{
                padding: "5px 0 5px 14px", marginLeft: -2, fontSize: 12.5,
                borderLeft: `2px solid ${activeId === h.id ? color : "transparent"}`,
                color: activeId === h.id ? "var(--text-primary)" : "var(--text-faint)",
                fontWeight: activeId === h.id ? 600 : 400,
              }}
            >
              {h.text}
            </a>
          ))}
        </div>
      </div>
      <style>{`
        @media (min-width: 1100px) {
          .toc-sidebar { display: block !important; }
        }
      `}</style>
    </aside>
  );
}
