import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, CornerDownLeft } from "lucide-react";
import { fuzzyFilter } from "../utils/fuzzy";
import { categoryColor } from "../utils/category";

export default function CommandPalette({ open, onClose, allTopics }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const results = fuzzyFilter(query, allTopics, (t) => `${t.title} ${t.category} ${t.summary}`).slice(0, 8);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => setActiveIndex(0), [query]);

  function handleKeyDown(e) {
    if (e.key === "Escape") onClose();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter" && results[activeIndex]) {
      navigate(`/topic/${results[activeIndex].slug}`);
      onClose();
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100,
            display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "12vh",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 560, maxWidth: "90vw", background: "var(--card-elevated)",
              border: "1px solid var(--border-bright)", borderRadius: "var(--radius-lg)",
              boxShadow: "var(--shadow-lg)", overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
              <Search size={17} color="var(--text-faint)" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search topics, categories, concepts…"
                style={{
                  flex: 1, background: "none", border: "none", outline: "none",
                  color: "var(--text-primary)", fontSize: 15,
                }}
              />
              <kbd style={{ fontSize: 11, color: "var(--text-faint)", border: "1px solid var(--border)", borderRadius: 4, padding: "2px 6px" }}>
                Esc
              </kbd>
            </div>

            <div style={{ maxHeight: 360, overflowY: "auto", padding: 6 }}>
              {results.length === 0 ? (
                <div style={{ padding: 24, textAlign: "center", color: "var(--text-faint)", fontSize: 13.5 }}>
                  {query ? "No matches." : "Start typing to search…"}
                </div>
              ) : (
                results.map((t, i) => (
                  <div
                    key={t.slug}
                    onClick={() => {
                      navigate(`/topic/${t.slug}`);
                      onClose();
                    }}
                    onMouseEnter={() => setActiveIndex(i)}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                      borderRadius: "var(--radius-sm)", cursor: "pointer",
                      background: i === activeIndex ? "var(--hover)" : "transparent",
                    }}
                  >
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: categoryColor(t.category), flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {t.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-faint)" }}>{t.category}</div>
                    </div>
                    {i === activeIndex && <CornerDownLeft size={14} color="var(--text-faint)" />}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
