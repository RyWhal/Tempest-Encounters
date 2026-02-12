export * from './validation.js';
export * from './formula.js';
export * from './computation.js';
export * from './scene.js';
export * from './serialization.js';

export function renameDefenseLabel(rules, defenseId, newLabel) {
  const updated = structuredClone(rules);
  const stat = updated.derivedStats.find((d) => d.id === defenseId);
  if (stat) stat.label = newLabel;
  if (updated.ui?.labels) updated.ui.labels[defenseId] = newLabel;
  return updated;
}
