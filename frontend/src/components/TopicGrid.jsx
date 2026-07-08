import ConceptCard from "./ConceptCard";

export default function TopicGrid({ topics, onToggleBookmark, onSetStatus, linkPrefix, emptyMessage }) {
  if (topics.length === 0) {
    return (
      <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-faint)", fontSize: 14 }}>
        {emptyMessage || "Nothing here yet."}
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
      {topics.map((t) => (
        <ConceptCard
          key={t.slug}
          topic={t}
          onToggleBookmark={onToggleBookmark}
          onSetStatus={onSetStatus}
          linkTo={linkPrefix ? `${linkPrefix}/${t.slug}` : undefined}
        />
      ))}
    </div>
  );
}
