export function normalizeSavedProgress(saved, lineCount) {
  if (!saved || typeof saved !== "object" || !Number.isInteger(saved.line)) return null;
  const flags = saved.flags && typeof saved.flags === "object" && !Array.isArray(saved.flags)
    ? saved.flags : {};
  const backlog = Array.isArray(saved.backlog)
    ? saved.backlog.filter(item => item && typeof item.speaker === "string" && typeof item.text === "string")
    : [];
  return {
    line: Math.max(0, Math.min(saved.line, lineCount)),
    flags,
    backlog,
    pendingReply: typeof saved.pendingReply === "string" ? saved.pendingReply : ""
  };
}

export function resolveDisplayLine(lines, progress) {
  if (progress && typeof progress.pendingReply === "string" && progress.pendingReply.length) {
    return ["Shila", progress.pendingReply];
  }
  return lines[progress.line] || ["Narrator", ""];
}
