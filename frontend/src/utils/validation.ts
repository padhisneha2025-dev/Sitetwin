const SAFE_LABEL_RE = /^[A-Za-z0-9\s\-_.,()&/']+$/;

export function validateSafeLabel(raw: string, fieldLabel = "Value"): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2) {
    return `${fieldLabel} must be at least 2 characters.`;
  }
  if (!SAFE_LABEL_RE.test(trimmed)) {
    return `${fieldLabel} contains disallowed characters (avoid ; < > { }).`;
  }
  return null;
}

export interface TaskValidationTarget {
  id: string;
  name: string;
  depends_on: string[];
}

export function validateDailyTaskGraph(tasks: TaskValidationTarget[]): string | null {
  const ids = new Set<string>();
  for (const t of tasks) {
    const cleanId = t.id.trim();
    if (!cleanId) return "Every task must have a non-empty Task ID.";
    if (ids.has(cleanId)) return `Duplicate Task ID detected: "${cleanId}".`;
    ids.add(cleanId);
    if (!t.name.trim()) return `Task "${cleanId}" requires a name.`;
  }

  for (const t of tasks) {
    for (const dep of t.depends_on) {
      if (dep === t.id) return `Task "${t.id}" cannot depend on itself.`;
      if (!ids.has(dep)) return `Task "${t.id}" references unknown dependency "${dep}".`;
    }
  }

  const adj = new Map<string, string[]>();
  for (const t of tasks) {
    adj.set(t.id, t.depends_on);
  }
  const state = new Map<string, 0 | 1 | 2>();
  const hasCycle = (node: string): boolean => {
    state.set(node, 1);
    for (const dep of adj.get(node) ?? []) {
      const st = state.get(dep) ?? 0;
      if (st === 1) return true;
      if (st === 0 && hasCycle(dep)) return true;
    }
    state.set(node, 2);
    return false;
  };
  for (const t of tasks) {
    if ((state.get(t.id) ?? 0) === 0 && hasCycle(t.id)) {
      return `Circular dependency detected involving task "${t.id}".`;
    }
  }
  return null;
}
