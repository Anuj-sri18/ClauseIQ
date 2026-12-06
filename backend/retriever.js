class MinHeap {
  constructor(k) {
    this.k = k;
    this.heap = [];
  }

  push(item) {
    if (this.heap.length < this.k) {
      this.heap.push(item);
      this.bubbleUp(this.heap.length - 1);
    } else if (item.score > this.heap[0].score) {
      this.heap[0] = item;
      this.sinkDown(0);
    }
  }

  bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.heap[parent].score <= this.heap[idx].score) break;
      [this.heap[parent], this.heap[idx]] = [this.heap[idx], this.heap[parent]];
      idx = parent;
    }
  }

  sinkDown(idx) {
    const n = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      if (left < n && this.heap[left].score < this.heap[smallest].score)
        smallest = left;
      if (right < n && this.heap[right].score < this.heap[smallest].score)
        smallest = right;
      if (smallest === idx) break;
      [this.heap[idx], this.heap[smallest]] = [
        this.heap[smallest],
        this.heap[idx],
      ];
      idx = smallest;
    }
  }

  getSortedTopK() {
    return [...this.heap].sort((a, b) => b.score - a.score);
  }
}

const STOPWORDS = new Set([
  "the",
  "is",
  "in",
  "at",
  "of",
  "on",
  "and",
  "a",
  "to",
  "for",
  "with",
  "as",
  "by",
  "that",
  "this",
  "it",
  "are",
  "be",
  "or",
  "from",
  "what",
  "how",
  "when",
  "where",
  "who",
  "which",
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

export function chunkDocument(rawText, chunkSize = 750, overlap = 150) {
  const clean = rawText.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;
  let id = 1;

  while (start < clean.length) {
    const end = Math.min(start + chunkSize, clean.length);
    chunks.push({
      id: id++,
      text: clean.slice(start, end).trim(),
    });
    if (end === clean.length) break;
    start += chunkSize - overlap;
  }
  return chunks;
}

export function retrieveTopChunks(chunks, query, k = 4) {
  const queryTokens = tokenize(query);
  if (!queryTokens.length || !chunks.length) return [];

  const querySet = new Set(queryTokens);
  const topKHeap = new MinHeap(k);

  for (const chunk of chunks) {
    const chunkTokens = tokenize(chunk.text);
    if (!chunkTokens.length) continue;

    let matchCount = 0;
    const matchedTerms = new Set();

    for (const token of chunkTokens) {
      if (querySet.has(token)) {
        matchCount++;
        matchedTerms.add(token);
      }
    }

    if (matchCount === 0) continue;

    const coverage = matchedTerms.size / querySet.size;
    const density = matchCount / Math.sqrt(chunkTokens.length);
    const score = Number((coverage * 0.7 + density * 0.3).toFixed(4));

    topKHeap.push({ ...chunk, score });
  }

  return topKHeap.getSortedTopK();
}
