import { computeEncounterBudget } from './computation.js';
import { evaluateFormula } from './formula.js';

function pickWeighted(items) {
  const total = items.reduce((acc, i) => acc + (i.weight ?? 1), 0);
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= item.weight ?? 1;
    if (roll <= 0) return item;
  }
  return items[0];
}

function drawPrompt(table) {
  if (!table?.entries?.length) return [];
  return [pickWeighted(table.entries).text];
}

export function generateScene({ rules, content, sceneTypeId, party, title, tags = [] }) {
  const sceneType = rules.sceneTypes.find((s) => s.id === sceneTypeId) ?? rules.sceneTypes[0];
  const templates = rules.generators.sceneTemplates.filter((t) => t.sceneTypeId === sceneType.id);
  const template = pickWeighted(templates);

  const scene = {
    id: `scene-${crypto.randomUUID()}`,
    title: title ?? template.label,
    createdAtISO: new Date().toISOString(),
    rulesPackId: rules.meta.id,
    sceneTypeId: sceneType.id,
    party,
    tags: [...(template.tags ?? []), ...tags],
    narrative: { enabled: Boolean(rules.narrativeMechanic?.enabled) }
  };

  if (sceneType.features.usesAdversaries) {
    const adversaries = [];
    const allowed = content.adversaries.filter((a) => !template.generation.adversaryPlan?.allowedRoleIds || template.generation.adversaryPlan.allowedRoleIds.includes(a.roleId));
    if (template.generation.adversaryPlan?.strategy === 'fixedList') {
      adversaries.push({ profileId: allowed[0].id, count: 1 });
    } else {
      adversaries.push({ profileId: pickWeighted(allowed).id, count: Math.max(1, Math.ceil((party.size ?? 4) / 2)) });
    }
    scene.combat = {
      adversaries,
      turnModelId: rules.turnModel?.id,
      budget: computeEncounterBudget({ ...scene, combat: { adversaries } }, rules, content)
    };
  }

  if (sceneType.features.usesProgressTrack || sceneType.features.usesClock || sceneType.mode !== 'combat') {
    const successTarget = template.generation.progressPlan?.successThresholdFormula
      ? evaluateFormula(template.generation.progressPlan.successThresholdFormula, { attrs: {}, vars: { partySize: party.size, tier: party.tier ?? 1 } })
      : party.size + (party.tier ?? 1);
    const failureLimit = template.generation.progressPlan?.failureThresholdFormula
      ? evaluateFormula(template.generation.progressPlan.failureThresholdFormula, { attrs: {}, vars: { partySize: party.size, tier: party.tier ?? 1 } })
      : null;
    const segments = template.generation.clockPlan?.segmentsFormula
      ? evaluateFormula(template.generation.clockPlan.segmentsFormula, { attrs: {}, vars: { partySize: party.size, tier: party.tier ?? 1 } })
      : undefined;

    scene.progress = {
      objective: `Complete ${template.label}`,
      successTarget,
      failureLimit,
      clock: { enabled: template.generation.clockPlan?.enabled ?? false, segments, current: 0 },
      routeGraph: sceneType.features.usesRouteGraph ? { nodes: [], edges: [] } : null
    };
  }

  const positiveTable = content.promptTables.find((p) => p.id === template.generation.promptTables?.positiveTableId);
  const negativeTable = content.promptTables.find((p) => p.id === template.generation.promptTables?.negativeTableId);
  const twistTable = content.promptTables.find((p) => p.id === template.generation.promptTables?.twistTableId);

  scene.narrative = {
    enabled: Boolean(rules.narrativeMechanic?.enabled),
    positivePrompts: drawPrompt(positiveTable),
    negativePrompts: drawPrompt(negativeTable),
    twistPrompts: drawPrompt(twistTable)
  };

  return scene;
}

export function regenerateSection(scene, sectionKey, deps) {
  if (sectionKey === 'narrative') {
    const { content, template } = deps;
    const positiveTable = content.promptTables.find((p) => p.id === template.generation.promptTables?.positiveTableId);
    return {
      ...scene,
      narrative: {
        ...scene.narrative,
        positivePrompts: drawPrompt(positiveTable)
      }
    };
  }
  if (sectionKey === 'combatBudget') {
    const budget = computeEncounterBudget(scene, deps.rules, deps.content);
    return { ...scene, combat: { ...scene.combat, budget } };
  }
  return scene;
}
