export const CATEGORY_VAR = {
  Networking: "--cat-networking",
  Storage: "--cat-storage",
  Caching: "--cat-caching",
  Scalability: "--cat-scalability",
  Performance: "--cat-performance",
  Security: "--cat-security",
  Architecture: "--cat-architecture",
};

export function categoryColor(category) {
  const v = CATEGORY_VAR[category] || "--cat-architecture";
  return `var(${v})`;
}

export const LEVEL_VAR = {
  BASICS: "--success",
  INTERMEDIATE: "--warning",
  ADVANCED: "--danger",
};

export function levelColor(level) {
  const v = LEVEL_VAR[level] || "--success";
  return `var(${v})`;
}

export function statusLabel(status) {
  if (status === "mastered") return "Mastered";
  if (status === "learning") return "Learning";
  return "Not started";
}

export function statusColor(status) {
  if (status === "mastered") return "var(--success)";
  if (status === "learning") return "var(--warning)";
  return "var(--text-faint)";
}
