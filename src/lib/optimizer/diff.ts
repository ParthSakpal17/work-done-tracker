/**
 * Dependency-free line diff used by the side-by-side revision comparison.
 * Classic LCS over normalised lines — small enough for resume-sized documents.
 */

export type DiffKind = "equal" | "added" | "removed" | "changed";

export type DiffRow = {
  kind: DiffKind;
  left: string | null;
  right: string | null;
};

export type DiffSummary = {
  added: number;
  removed: number;
  changed: number;
  unchanged: number;
};

function splitLines(text: string): string[] {
  return text.replace(/\r/g, "").split("\n");
}

const key = (line: string) => line.trim().replace(/\s+/g, " ").toLowerCase();

/** Rough similarity (0-1) so a tweaked line reads as "changed", not add+remove. */
function similarity(a: string, b: string): number {
  const left = new Set(key(a).split(" ").filter(Boolean));
  const right = new Set(key(b).split(" ").filter(Boolean));
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / Math.max(left.size, right.size);
}

export function diffLines(before: string, after: string): DiffRow[] {
  const left = splitLines(before);
  const right = splitLines(after);
  const rows = left.length + 1;
  const cols = right.length + 1;

  // LCS table over normalised line keys.
  const table: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      table[i]![j]! =
        key(left[i]!) === key(right[j]!)
          ? table[i + 1]![j + 1]! + 1
          : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }

  const raw: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (key(left[i]!) === key(right[j]!)) {
      raw.push({ kind: "equal", left: left[i]!, right: right[j]! });
      i += 1;
      j += 1;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) {
      raw.push({ kind: "removed", left: left[i]!, right: null });
      i += 1;
    } else {
      raw.push({ kind: "added", left: null, right: right[j]! });
      j += 1;
    }
  }
  while (i < left.length) {
    raw.push({ kind: "removed", left: left[i]!, right: null });
    i += 1;
  }
  while (j < right.length) {
    raw.push({ kind: "added", left: null, right: right[j]! });
    j += 1;
  }

  // Pair adjacent remove/add runs that are clearly the same line, rewritten.
  const merged: DiffRow[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const current = raw[index]!;
    const next = raw[index + 1];
    if (
      current.kind === "removed" &&
      next?.kind === "added" &&
      similarity(current.left ?? "", next.right ?? "") >= 0.4
    ) {
      merged.push({ kind: "changed", left: current.left, right: next.right });
      index += 1;
      continue;
    }
    merged.push(current);
  }

  return merged;
}

export function summarizeDiff(rows: DiffRow[]): DiffSummary {
  return rows.reduce<DiffSummary>(
    (summary, row) => {
      if (row.kind === "added") summary.added += 1;
      else if (row.kind === "removed") summary.removed += 1;
      else if (row.kind === "changed") summary.changed += 1;
      else summary.unchanged += 1;
      return summary;
    },
    { added: 0, removed: 0, changed: 0, unchanged: 0 },
  );
}
