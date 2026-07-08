import { useEffect, useState } from "react";
import { api } from "../api";
import TopicGrid from "../components/TopicGrid";

export default function ContinueLearning() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);

  function reload() {
    return api.getContinueLearning().then(setTopics);
  }

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, []);

  async function handleToggleBookmark(slug) {
    await api.toggleBookmark(slug);
    reload();
  }

  async function handleSetStatus(slug, status) {
    await api.setProgress(slug, status);
    reload();
  }

  return (
    <div style={{ padding: "32px 40px 80px", maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 20px" }}>Continue Learning</h1>
      {loading ? (
        <p style={{ color: "var(--text-secondary)" }}>Loading…</p>
      ) : (
        <TopicGrid
          topics={topics}
          onToggleBookmark={handleToggleBookmark}
          onSetStatus={handleSetStatus}
          emptyMessage="Nothing in progress — mark a topic as 'learning' to see it here."
        />
      )}
    </div>
  );
}
