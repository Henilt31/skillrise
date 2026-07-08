import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink, AlertTriangle } from "lucide-react";

function getYouTubeEmbed(url) {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function getVimeoEmbed(url) {
  const m = url.match(/vimeo\.com\/(\d+)/);
  return m ? `https://player.vimeo.com/video/${m[1]}` : null;
}

function isPdf(url) {
  return /\.pdf(\?|#|$)/i.test(url);
}

export default function ResourceViewer({ url, onClose }) {
  const [loadFailed, setLoadFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoadFailed(false);
    setLoading(true);
    // Many external sites block iframe embedding via X-Frame-Options / CSP -
    // the browser silently refuses to render rather than firing an error
    // event, so we can't reliably detect that case. This timeout is a
    // reasonable middle ground: if nothing has rendered after a few
    // seconds, offer the fallback instead of leaving a blank frame.
    const timer = setTimeout(() => setLoading(false), 2500);
    return () => clearTimeout(timer);
  }, [url]);

  if (!url) return null;

  const youtubeEmbed = getYouTubeEmbed(url);
  const vimeoEmbed = getVimeoEmbed(url);
  const embedUrl = youtubeEmbed || vimeoEmbed || url;
  const isMedia = !!(youtubeEmbed || vimeoEmbed);
  const pdf = isPdf(url);

  let hostname = "";
  try {
    hostname = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    hostname = url;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            width: "min(1100px, 100%)", height: "min(85vh, 800px)", background: "var(--card-elevated)",
            border: "1px solid var(--border-bright)", borderRadius: "var(--radius-lg)", overflow: "hidden",
            display: "flex", flexDirection: "column", boxShadow: "var(--shadow-lg)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontSize: 13, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {hostname}
            </span>
            <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-faint)", display: "flex", padding: 4 }} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <div style={{ flex: 1, position: "relative", background: isMedia ? "#000" : "var(--surface)" }}>
            {loading && (
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-faint)", fontSize: 13 }}>
                Loading…
              </div>
            )}
            <iframe
              src={embedUrl}
              title="Embedded resource"
              onLoad={() => setLoading(false)}
              allow={isMedia ? "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" : undefined}
              allowFullScreen={isMedia}
              style={{ width: "100%", height: "100%", border: "none" }}
            />
            {!loading && !isMedia && !pdf && (
              <div
                style={{
                  position: "absolute", bottom: 12, left: 12, right: 12, display: "flex", alignItems: "center",
                  gap: 8, background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
                  padding: "8px 12px", fontSize: 12, color: "var(--text-faint)",
                }}
              >
                <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>
                  If this looks blank, {hostname} may block embedding in other sites.
                </span>
                <a
                  href={url} target="_blank" rel="noreferrer"
                  style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--primary)", flexShrink: 0 }}
                >
                  Open anyway <ExternalLink size={12} />
                </a>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
