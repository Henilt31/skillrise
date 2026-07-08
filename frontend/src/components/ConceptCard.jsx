import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Bookmark, MoreVertical, HelpCircle, Layers, Clock } from "lucide-react";
import { categoryColor, levelColor } from "../utils/category";
import ProgressRing from "./ProgressRing";

export default function ConceptCard({ topic, onToggleBookmark, onSetStatus, linkTo }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const color = categoryColor(topic.category);

  useEffect(() => {
    function onClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      style={{
        background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)",
        padding: 20, display: "flex", flexDirection: "column", gap: 12, cursor: "pointer",
        boxShadow: "var(--shadow-sm)", position: "relative",
      }}
      onClick={() => navigate(linkTo || `/topic/${topic.slug}`)}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span
          style={{
            fontSize: 11, fontWeight: 600, letterSpacing: "0.04em", color,
            background: `color-mix(in srgb, ${color} 14%, transparent)`,
            padding: "4px 9px", borderRadius: 999,
          }}
        >
          {topic.category}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }} onClick={(e) => e.stopPropagation()}>
          <ProgressRing status={topic.status} size={26} />
          <div style={{ position: "relative" }} ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              style={{ background: "none", border: "none", color: "var(--text-faint)", display: "flex", padding: 2 }}
              aria-label="More actions"
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div
                style={{
                  position: "absolute", right: 0, top: 24, background: "var(--card-elevated)",
                  border: "1px solid var(--border-bright)", borderRadius: "var(--radius-sm)",
                  boxShadow: "var(--shadow-md)", zIndex: 10, minWidth: 168, overflow: "hidden",
                }}
              >
                <MenuItem onClick={() => { onSetStatus(topic.slug, "learning"); setMenuOpen(false); }}>
                  Mark as learning
                </MenuItem>
                <MenuItem onClick={() => { onSetStatus(topic.slug, "mastered"); setMenuOpen(false); }}>
                  Mark as mastered
                </MenuItem>
                <MenuItem onClick={() => { onSetStatus(topic.slug, "not_started"); setMenuOpen(false); }}>
                  Reset progress
                </MenuItem>
                <MenuItem onClick={() => { onToggleBookmark(topic.slug); setMenuOpen(false); }}>
                  {topic.bookmarked ? "Remove bookmark" : "Add bookmark"}
                </MenuItem>
              </div>
            )}
          </div>
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: "0 0 6px", lineHeight: 1.3 }}>{topic.title}</h3>
        <p
          style={{
            fontSize: 13, color: "var(--text-secondary)", margin: 0, lineHeight: 1.55,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}
        >
          {topic.summary}
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
        <span
          style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.05em", color: levelColor(topic.level), textTransform: "uppercase" }}
        >
          {topic.level}
        </span>
        <MetaItem icon={Clock} label={`${topic.reading_time_minutes} min`} />
        <MetaItem icon={HelpCircle} label={`${topic.quiz_count} quiz`} />
        <MetaItem icon={Layers} label={`${topic.concepts_count} concepts`} />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(topic.slug);
          }}
          style={{ marginLeft: "auto", background: "none", border: "none", color: topic.bookmarked ? "var(--warning)" : "var(--text-faint)" }}
          aria-label="Toggle bookmark"
        >
          <Bookmark size={16} fill={topic.bookmarked ? "currentColor" : "none"} />
        </button>
      </div>
    </motion.div>
  );
}

function MetaItem({ icon: Icon, label }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11.5, color: "var(--text-faint)" }}>
      <Icon size={12.5} />
      {label}
    </span>
  );
}

function MenuItem({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="concept-menu-item"
      style={{
        display: "block", width: "100%", textAlign: "left", padding: "9px 14px",
        background: "none", border: "none", color: "var(--text-primary)", fontSize: 13,
      }}
    >
      {children}
    </button>
  );
}
