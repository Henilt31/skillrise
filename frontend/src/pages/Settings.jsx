import { useEffect, useState } from "react";
import { Sun, Moon, HardDrive, Calendar, RefreshCw, Check } from "lucide-react";
import { api } from "../api";
import { useTheme } from "../context/ThemeContext";
import { usePack } from "../context/PackContext";

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const { packs, activePack, switchPack } = usePack();
  const [goal, setGoal] = useState(5);
  const [saved, setSaved] = useState(false);
  const [repoInfo, setRepoInfo] = useState(null);
  const [syncing, setSyncing] = useState(null);

  useEffect(() => {
    api.getSettings().then((s) => setGoal(s.weekly_goal));
    api.getRepoInfo().then(setRepoInfo);
  }, [activePack?.slug]);

  async function saveGoal() {
    await api.updateSettings({ weekly_goal: Number(goal) });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function handleSync(slug) {
    setSyncing(slug);
    try {
      await api.syncPack(slug);
    } finally {
      setSyncing(null);
    }
  }

  return (
    <div style={{ padding: "32px 40px 80px", maxWidth: 680, margin: "0 auto" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 24px" }}>Settings</h1>

      <Card title="Appearance">
        <Row
          label="Theme"
          control={
            <button
              onClick={toggleTheme}
              style={{
                display: "flex", alignItems: "center", gap: 8, background: "var(--card-elevated)",
                border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "8px 14px",
                color: "var(--text-primary)", fontSize: 13,
              }}
            >
              {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
              {theme === "dark" ? "Dark" : "Light"}
            </button>
          }
        />
      </Card>

      <Card title="Learning goal">
        <Row
          label="Topics mastered per week"
          control={
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="number"
                min={1}
                max={50}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                style={{
                  width: 70, background: "var(--card-elevated)", border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)", color: "var(--text-primary)", padding: "8px 10px", fontSize: 13,
                }}
              />
              <button
                onClick={saveGoal}
                style={{
                  background: "var(--primary)", border: "none", borderRadius: "var(--radius-sm)",
                  color: "#fff", padding: "8px 14px", fontSize: 13, fontWeight: 600,
                }}
              >
                {saved ? "Saved ✓" : "Save"}
              </button>
            </div>
          }
        />
      </Card>

      {repoInfo && (
        <Card title="Content info">
          <Row
            label={<span style={{ display: "flex", alignItems: "center", gap: 8 }}><Calendar size={14} /> Content last updated</span>}
            control={<span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{repoInfo.content_updated_at}</span>}
          />
          <Row
            label={<span style={{ display: "flex", alignItems: "center", gap: 8 }}><HardDrive size={14} /> Local database size</span>}
            control={<span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{repoInfo.db_size_kb} KB</span>}
          />
          <Row
            label="Topics loaded"
            control={<span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{repoInfo.topics_parsed}</span>}
          />
        </Card>
      )}

      <Card title="Content packs">
        <p style={{ fontSize: 12.5, color: "var(--text-faint)", margin: "-6px 0 4px" }}>
          Switch which pack is active, or re-sync a pack's content.
        </p>
        {packs.map((p) => (
          <div key={p.slug} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.accent_color, flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-faint)" }}>{p.topics_mastered}/{p.topics_total} mastered</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <button
                onClick={() => handleSync(p.slug)}
                disabled={syncing === p.slug}
                title="Re-sync from manifest"
                style={{ background: "none", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 6, color: "var(--text-faint)", display: "flex" }}
              >
                <RefreshCw size={13} className={syncing === p.slug ? "spin" : ""} />
              </button>
              {p.slug === activePack?.slug ? (
                <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "var(--success)" }}>
                  <Check size={13} /> Active
                </span>
              ) : (
                <button
                  onClick={() => switchPack(p.slug)}
                  style={{ background: "var(--card-elevated)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "6px 12px", fontSize: 12, color: "var(--text-primary)" }}
                >
                  Activate
                </button>
              )}
            </div>
          </div>
        ))}
        <style>{`.spin { animation: spin 0.8s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </Card>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 20, marginBottom: 18, boxShadow: "var(--shadow-sm)" }}>
      <h2 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 14px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {title}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{children}</div>
    </div>
  );
}

function Row({ label, control }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ fontSize: 13.5 }}>{label}</span>
      {control}
    </div>
  );
}
