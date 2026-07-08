import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "../api";
import { categoryColor } from "../utils/category";
import TopicGrid from "../components/TopicGrid";

const DESCRIPTIONS = {
  Networking: "How requests travel: DNS, CDNs, load balancers, and reverse proxies.",
  Storage: "Databases, replication, and how systems keep data durable and consistent.",
  Caching: "Speeding up reads and reducing load with caching strategies and invalidation.",
  Scalability: "Consistency, availability, and patterns for growing beyond one machine.",
  Performance: "Latency vs. throughput and the trade-offs that shape system design.",
  Security: "Fundamentals for protecting systems, data, and communication.",
  Architecture: "Interview approach, high-level design process, and worked examples.",
};

export default function Category() {
  const { name } = useParams();
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getCategories(), api.getTopics({ category: name })])
      .then(([cats, t]) => {
        setMeta(cats.find((c) => c.name === name) || null);
        setTopics(t);
      })
      .finally(() => setLoading(false));
  }, [name]);

  async function handleToggleBookmark(slug) {
    await api.toggleBookmark(slug);
    api.getTopics({ category: name }).then(setTopics);
  }

  async function handleSetStatus(slug, status) {
    await api.setProgress(slug, status);
    Promise.all([api.getCategories(), api.getTopics({ category: name })]).then(([cats, t]) => {
      setMeta(cats.find((c) => c.name === name) || null);
      setTopics(t);
    });
  }

  const color = categoryColor(name);
  const totalMinutes = topics.reduce((sum, t) => sum + t.reading_time_minutes, 0);

  return (
    <div style={{ padding: "32px 40px 80px", maxWidth: 1200, margin: "0 auto" }}>
      <button
        onClick={() => navigate("/")}
        style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--text-secondary)", fontSize: 13.5, marginBottom: 20 }}
      >
        <ArrowLeft size={15} /> Dashboard
      </button>

      <div
        style={{
          borderRadius: "var(--radius-lg)", padding: 28, marginBottom: 28,
          background: `linear-gradient(135deg, color-mix(in srgb, ${color} 16%, var(--card)), var(--card))`,
          border: "1px solid var(--border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: color }} />
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>{name}</h1>
        </div>
        <p style={{ color: "var(--text-secondary)", fontSize: 14.5, margin: "0 0 18px", maxWidth: 560 }}>
          {DESCRIPTIONS[name] || "A category of system design topics."}
        </p>

        {meta && (
          <div style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
            <MetaStat label="Topics" value={meta.total} />
            <MetaStat label="Mastered" value={`${meta.mastered}/${meta.total}`} />
            <MetaStat label="Est. time" value={`${totalMinutes} min`} />
            <MetaStat label="Basics" value={meta.basics} dotColor="var(--success)" />
            <MetaStat label="Intermediate" value={meta.intermediate} dotColor="var(--warning)" />
            <MetaStat label="Advanced" value={meta.advanced} dotColor="var(--danger)" />
          </div>
        )}
      </div>

      {loading ? (
        <p style={{ color: "var(--text-secondary)" }}>Loading…</p>
      ) : (
        <TopicGrid topics={topics} onToggleBookmark={handleToggleBookmark} onSetStatus={handleSetStatus} />
      )}
    </div>
  );
}

function MetaStat({ label, value, dotColor }) {
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {dotColor && <span style={{ width: 6, height: 6, borderRadius: "50%", background: dotColor }} />}
        {label}
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{value}</div>
    </div>
  );
}
