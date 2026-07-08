import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, RefreshCw } from "lucide-react";
import { usePack } from "../context/PackContext";

export default function PackSwitcher() {
  const { packs, activePack, switchPack } = usePack();
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (!activePack) return null;

  async function handleSwitch(slug) {
    setSwitching(true);
    await switchPack(slug);
    setSwitching(false);
    setOpen(false);
  }

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="focus-ring"
        style={{
          display: "flex", alignItems: "center", gap: 8, background: "var(--card)",
          border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
          padding: "7px 12px", color: "var(--text-primary)", fontSize: 13, fontWeight: 500,
        }}
      >
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: activePack.accent_color }} />
        {activePack.name}
        <ChevronDown size={14} color="var(--text-faint)" />
      </button>

      {open && (
        <div
          style={{
            position: "absolute", top: 40, left: 0, minWidth: 260, background: "var(--card-elevated)",
            border: "1px solid var(--border-bright)", borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)", zIndex: 30, overflow: "hidden",
          }}
        >
          <div style={{ padding: "8px 12px", fontSize: 11, fontWeight: 600, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Content packs
          </div>
          {packs.map((p) => (
            <button
              key={p.slug}
              onClick={() => handleSwitch(p.slug)}
              disabled={switching}
              style={{
                display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
                padding: "10px 14px", background: p.slug === activePack.slug ? "var(--hover)" : "none",
                border: "none", color: "var(--text-primary)", fontSize: 13.5,
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: p.accent_color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div>{p.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{p.topics_mastered}/{p.topics_total} mastered</div>
              </div>
              {p.slug === activePack.slug && <Check size={14} color="var(--success)" />}
            </button>
          ))}
          {switching && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", fontSize: 12, color: "var(--text-faint)" }}>
              <RefreshCw size={12} className="spin" /> Switching…
            </div>
          )}
          <style>{`
            .spin { animation: spin 0.8s linear infinite; }
            @keyframes spin { to { transform: rotate(360deg); } }
          `}</style>
        </div>
      )}
    </div>
  );
}
