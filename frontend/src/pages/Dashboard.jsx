import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Flame, Target, TrendingUp } from "lucide-react";
import { api } from "../api";
import { categoryColor } from "../utils/category";
import TopicGrid from "../components/TopicGrid";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [continueLearning, setContinueLearning] = useState([]);
  const [recent, setRecent] = useState([]);
  const [topics, setTopics] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadAll = useCallback(() => {
    return Promise.all([
      api.getStats(),
      api.getCategories(),
      api.getContinueLearning(),
      api.getRecent(),
      api.getTopics({}),
    ]).then(([s, cats, cl, rec, t]) => {
      setStats(s);
      setCategories(cats);
      setContinueLearning(cl);
      setRecent(rec);
      setTopics(t);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    loadAll().catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [loadAll]);

  useEffect(() => {
    if (loading) return;
    api.getTopics({ category: activeCategory, search }).then(setTopics).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, search]);

  async function handleToggleBookmark(slug) {
    await api.toggleBookmark(slug);
    api.getTopics({ category: activeCategory, search }).then(setTopics);
  }

  async function handleSetStatus(slug, status) {
    await api.setProgress(slug, status);
    loadAll();
  }

  if (error) {
    return (
      <div style={{ padding: 80, textAlign: "center", maxWidth: 480, margin: "0 auto" }}>
        <p style={{ fontWeight: 600 }}>Could not reach the API.</p>
        <p style={{ color: "var(--text-secondary)", fontSize: 13.5 }}>{error}</p>
        <p style={{ color: "var(--text-faint)", fontSize: 13 }}>Make sure the backend is running (see README).</p>
      </div>
    );
  }

  const weeklyPct = stats ? Math.min(100, Math.round((stats.mastered_this_week / Math.max(1, stats.weekly_goal)) * 100)) : 0;

  return (
    <div style={{ padding: "32px 40px 80px", maxWidth: 1320, margin: "0 auto" }}>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: "0 0 4px" }}>Welcome back 👋</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: 14.5, margin: "0 0 24px" }}>
          Here's where you left off with system design.
        </p>
      </motion.div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 36 }}>
        <StatCard icon={Flame} color="var(--warning)" value={stats?.current_streak ?? 0} label="Day streak" sub={`Best: ${stats?.best_streak ?? 0}`} />
        <StatCard icon={TrendingUp} color="var(--success)" value={`${stats?.percent_complete ?? 0}%`} label="Overall progress" sub={`${stats?.mastered ?? 0}/${stats?.total ?? 0} mastered`} />
        <WeeklyGoalCard mastered={stats?.mastered_this_week ?? 0} goal={stats?.weekly_goal ?? 5} pct={weeklyPct} />
      </div>

      {continueLearning.length > 0 && (
        <Section title="Continue learning">
          <TopicGrid topics={continueLearning} onToggleBookmark={handleToggleBookmark} onSetStatus={handleSetStatus} />
        </Section>
      )}

      {recent.length > 0 && (
        <Section title="Recently viewed">
          <TopicGrid topics={recent} onToggleBookmark={handleToggleBookmark} onSetStatus={handleSetStatus} />
        </Section>
      )}

      <Section title="Categories">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
          {categories.map((c) => (
            <div
              key={c.name}
              onClick={() => navigate(`/category/${encodeURIComponent(c.name)}`)}
              style={{
                background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)",
                padding: 18, cursor: "pointer", boxShadow: "var(--shadow-sm)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ width: 9, height: 9, borderRadius: "50%", background: categoryColor(c.name) }} />
                <strong style={{ fontSize: 14.5 }}>{c.name}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text-faint)", marginBottom: 8 }}>
                {c.mastered}/{c.total} mastered
              </div>
              <div style={{ height: 5, background: "var(--card-elevated)", borderRadius: 999, overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%", width: `${c.total ? (c.mastered / c.total) * 100 : 0}%`,
                    background: categoryColor(c.name), borderRadius: 999,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Browse all topics"
        right={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value)}
              style={{
                background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
                color: "var(--text-primary)", fontSize: 13, padding: "7px 10px",
              }}
            >
              <option value="All">All categories</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topics…"
              className="focus-ring"
              style={{
                background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
                color: "var(--text-primary)", fontSize: 13, padding: "7px 10px", width: 200,
              }}
            />
          </div>
        }
      >
        {loading ? (
          <p style={{ color: "var(--text-secondary)" }}>Loading…</p>
        ) : (
          <TopicGrid
            topics={topics}
            onToggleBookmark={handleToggleBookmark}
            onSetStatus={handleSetStatus}
            emptyMessage={`No topics match "${search}".`}
          />
        )}
      </Section>
    </div>
  );
}

function Section({ title, right, children }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <h2 style={{ fontSize: 16.5, fontWeight: 700, margin: 0 }}>{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

function StatCard({ icon: Icon, color, value, label, sub }) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 20, boxShadow: "var(--shadow-sm)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: `color-mix(in srgb, ${color} 16%, transparent)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={16} color={color} />
        </div>
        <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{label}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function WeeklyGoalCard({ mastered, goal, pct }) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 20, boxShadow: "var(--shadow-sm)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 10, background: "color-mix(in srgb, var(--primary) 16%, transparent)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Target size={16} color="var(--primary)" />
        </div>
        <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Weekly goal</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700 }}>{mastered}/{goal}</div>
      <div style={{ height: 5, background: "var(--card-elevated)", borderRadius: 999, overflow: "hidden", marginTop: 8 }}>
        <div style={{ height: "100%", width: `${pct}%`, background: "var(--primary)", borderRadius: 999 }} />
      </div>
    </div>
  );
}
