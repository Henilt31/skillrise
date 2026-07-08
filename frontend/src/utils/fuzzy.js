// Lightweight fuzzy matcher: scores how well `query` matches `text` as a
// subsequence (characters in order, not necessarily contiguous), rewarding
// contiguous runs and early matches. No external dependency needed for a
// dataset this size (tens of topics).
export function fuzzyScore(query, text) {
  if (!query) return 0;
  const q = query.toLowerCase();
  const t = text.toLowerCase();

  if (t.includes(q)) {
    return 1000 - t.indexOf(q);
  }

  let qi = 0;
  let score = 0;
  let run = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      run += 1;
      score += run;
      qi += 1;
    } else {
      run = 0;
    }
  }
  return qi === q.length ? score : -1;
}

export function fuzzyFilter(query, items, getText) {
  if (!query) return items;
  return items
    .map((item) => ({ item, score: fuzzyScore(query, getText(item)) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
