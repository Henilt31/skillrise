const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json();
}

export const api = {
  getCategories: () => request("/api/categories"),
  getTopics: ({ category, search } = {}) => {
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search) params.set("search", search);
    const qs = params.toString();
    return request(`/api/topics${qs ? `?${qs}` : ""}`);
  },
  getTopic: (slug) => request(`/api/topics/${slug}`),
  setProgress: (slug, status) =>
    request(`/api/progress/${slug}`, { method: "POST", body: JSON.stringify({ status }) }),
  toggleBookmark: (slug) => request(`/api/bookmarks/${slug}`, { method: "POST" }),
  getBookmarks: () => request("/api/bookmarks"),
  getQuiz: (slug) => request(`/api/quiz/${slug}`),
  submitQuiz: (slug, answers) =>
    request(`/api/quiz/${slug}/submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  getQuizAttempts: (slug) => request(`/api/quiz/${slug}/attempts`),
  getStats: () => request("/api/stats"),
  getNote: (slug) => request(`/api/notes/${slug}`),
  updateNote: (slug, content_md) =>
    request(`/api/notes/${slug}`, { method: "PUT", body: JSON.stringify({ content_md }) }),
  logView: (slug) => request(`/api/view/${slug}`, { method: "POST" }),
  getRecent: () => request("/api/recent"),
  getContinueLearning: () => request("/api/continue-learning"),
  getSettings: () => request("/api/settings"),
  updateSettings: (body) => request("/api/settings", { method: "PUT", body: JSON.stringify(body) }),
  getRepoInfo: () => request("/api/repo-info"),
  getPacks: () => request("/api/packs"),
  getActivePack: () => request("/api/packs/active"),
  activatePack: (slug) => request(`/api/packs/${slug}/activate`, { method: "POST" }),
  syncPack: (slug) => request(`/api/packs/${slug}/sync`, { method: "POST" }),
};

export const API_BASE = BASE;
