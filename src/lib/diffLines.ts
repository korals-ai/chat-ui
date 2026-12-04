import { diffArrays } from "diff";

interface LineDiff {
  added: Array<{ startLine: number; endLine: number }>;
  removed: Array<{ startLine: number; endLine: number }>;
  deletionPointsInNew: number[];
}

// Line numbers (1-based) the Monaco viewer flashes after an external edit.
// jsdiff's Myers diff finds the changed runs; a removed run with no added run
// beside it is a pure deletion, flashed on the new line where it happened.
export function computeLineDiff(oldText: string, newText: string): LineDiff {
  const diff: LineDiff = { added: [], removed: [], deletionPointsInNew: [] };
  if (oldText === newText) return diff;
  const newLines = newText.split("\n");
  const changes = diffArrays(oldText.split("\n"), newLines);

  let oldLine = 1;
  let newLine = 1;
  changes.forEach((change, i) => {
    const n = change.count;
    if (change.added) {
      diff.added.push({ startLine: newLine, endLine: newLine + n - 1 });
      newLine += n;
    } else if (change.removed) {
      diff.removed.push({ startLine: oldLine, endLine: oldLine + n - 1 });
      oldLine += n;
      const paired = changes[i - 1]?.added || changes[i + 1]?.added;
      if (!paired) {
        diff.deletionPointsInNew.push(Math.min(newLine, newLines.length));
      }
    } else {
      oldLine += n;
      newLine += n;
    }
  });
  return diff;
}

export function shouldRefetchOnPoll(params: {
  lastKnownMtime: number | null;
  serverMtime: number | null;
  dirty: boolean;
  tabHidden: boolean;
}): boolean {
  const { lastKnownMtime, serverMtime, dirty, tabHidden } = params;
  if (dirty || tabHidden) return false;
  if (serverMtime === null) return false;
  if (lastKnownMtime === null) return false;
  return serverMtime - lastKnownMtime > 1e-3;
}
