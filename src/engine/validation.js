export function validateRulesPack(rules) {
  const errors = [];
  if (!rules?.meta?.id) errors.push('meta.id is required');
  if (!Array.isArray(rules.attributes)) errors.push('attributes must be an array');
  if (!Array.isArray(rules.derivedStats)) errors.push('derivedStats must be an array');
  if (!Array.isArray(rules.sceneTypes)) errors.push('sceneTypes must be an array');
  if (!rules?.generators?.sceneTemplates) errors.push('generators.sceneTemplates is required');
  return { valid: errors.length === 0, errors };
}

export function validateContentPack(content) {
  const errors = [];
  if (!Array.isArray(content?.adversaries)) errors.push('adversaries must be an array');
  if (!Array.isArray(content?.promptTables)) errors.push('promptTables must be an array');
  return { valid: errors.length === 0, errors };
}

export function validateScene(scene) {
  const errors = [];
  if (!scene?.id) errors.push('scene.id is required');
  if (!scene?.rulesPackId) errors.push('scene.rulesPackId is required');
  if (!scene?.sceneTypeId) errors.push('scene.sceneTypeId is required');
  return { valid: errors.length === 0, errors };
}
