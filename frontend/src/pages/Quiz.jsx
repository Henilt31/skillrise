import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, RotateCcw, History } from "lucide-react";
import { api } from "../api";

export default function Quiz() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setQuestions(null);
    setResult(null);
    setAnswers({});
    Promise.all([api.getTopic(slug), api.getQuiz(slug), api.getQuizAttempts(slug)])
      .then(([t, qs, at]) => {
        setTopic(t);
        setQuestions(qs);
        setAttempts(at);
      })
      .catch((e) => setError(e.message));
  }, [slug]);

  function selectAnswer(questionId, choiceIndex) {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [questionId]: choiceIndex }));
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await api.submitQuiz(slug, answers);
      setResult(res);
      api.getQuizAttempts(slug).then(setAttempts);
    } finally {
      setSubmitting(false);
    }
  }

  function retry() {
    setAnswers({});
    setResult(null);
  }

  if (error) {
    return (
      <div style={{ padding: 80, textAlign: "center" }}>
        <p>Couldn't load this quiz.</p>
        <button onClick={() => navigate("/")} style={{ color: "var(--primary)", background: "none", border: "none" }}>&larr; back to dashboard</button>
      </div>
    );
  }

  if (!topic || !questions) {
    return <div style={{ padding: 80, textAlign: "center", color: "var(--text-secondary)" }}>Loading quiz…</div>;
  }

  if (questions.length === 0) {
    return (
      <div style={{ padding: 80, textAlign: "center" }}>
        <p>No quiz questions available for this topic yet.</p>
        <Link to={`/topic/${slug}`} style={{ color: "var(--primary)" }}>&larr; back to topic</Link>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "28px 32px 100px" }}>
      <button onClick={() => navigate(`/topic/${slug}`)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: "var(--text-secondary)", fontSize: 13.5, marginBottom: 18 }}>
        <ArrowLeft size={15} /> {topic.title}
      </button>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: "0 0 6px" }}>Quiz: {topic.title}</h1>
      <p style={{ color: "var(--text-faint)", fontSize: 13, margin: "0 0 20px" }}>Score 80% or higher to mark this topic as mastered.</p>

      {attempts.length > 0 && !result && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22, fontSize: 12.5, color: "var(--text-faint)" }}>
          <History size={13} />
          Previous attempts: {attempts.map((a) => `${a.score_pct}%`).join(", ")}
        </div>
      )}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
          style={{
            display: "flex", alignItems: "center", gap: 16, border: `1px solid ${result.score_pct >= 80 ? "var(--success)" : "var(--danger)"}`,
            borderRadius: "var(--radius-lg)", padding: "18px 22px", marginBottom: 26, background: "var(--card)",
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 700, color: result.score_pct >= 80 ? "var(--success)" : "var(--danger)" }}>
            {result.score_pct}%
          </span>
          <span style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
            {result.correct}/{result.total} correct{result.score_pct >= 80 ? " — topic marked as mastered" : ""}
          </span>
        </motion.div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {questions.map((q, idx) => {
          const chosen = answers[q.id];
          const detail = result?.details.find((d) => d.id === q.id);
          return (
            <div key={q.id}>
              <div style={{ fontSize: 15, marginBottom: 12, lineHeight: 1.5 }}>
                <span style={{ color: "var(--text-faint)", fontSize: 11, fontWeight: 700, marginRight: 8 }}>
                  Q{idx + 1} · {q.qtype === "true_false" ? "TRUE/FALSE" : "MULTIPLE CHOICE"}
                </span>
                <div style={{ marginTop: 4 }}>{q.question}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {q.choices.map((choice, i) => {
                  let border = "var(--border)";
                  let bg = "var(--card)";
                  if (chosen === i) border = "var(--primary)";
                  if (result) {
                    if (i === detail.correct_index) { border = "var(--success)"; bg = "color-mix(in srgb, var(--success) 8%, var(--card))"; }
                    else if (chosen === i && !detail.is_correct) { border = "var(--danger)"; bg = "color-mix(in srgb, var(--danger) 8%, var(--card))"; }
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => selectAnswer(q.id, i)}
                      disabled={!!result}
                      style={{
                        textAlign: "left", background: bg, border: `1px solid ${border}`, color: "var(--text-primary)",
                        borderRadius: "var(--radius-sm)", padding: "12px 14px", fontSize: 14, lineHeight: 1.5,
                      }}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 32, display: "flex", justifyContent: "flex-end" }}>
        {!result ? (
          <button
            disabled={answeredCount === 0 || submitting}
            onClick={handleSubmit}
            style={{
              background: answeredCount === 0 ? "var(--border-bright)" : "var(--primary)",
              color: answeredCount === 0 ? "var(--text-faint)" : "#fff",
              border: "none", borderRadius: "var(--radius-sm)", padding: "12px 22px", fontSize: 13.5, fontWeight: 700,
            }}
          >
            {submitting ? "Scoring…" : `Submit (${answeredCount}/${questions.length} answered)`}
          </button>
        ) : (
          <button
            onClick={retry}
            style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--primary)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", padding: "12px 22px", fontSize: 13.5, fontWeight: 700 }}
          >
            <RotateCcw size={14} /> Retry quiz
          </button>
        )}
      </div>
    </div>
  );
}
