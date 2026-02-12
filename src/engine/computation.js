import { evaluateFormula } from './formula.js';

function roundByMode(value, mode = 'none') {
  if (mode === 'nearestQuarter') return Math.round(value * 4) / 4;
  if (mode === 'nearestTenth') return Math.round(value * 10) / 10;
  return value;
}

export function computeDerivedStats(entity, rules) {
  const derived = {};
  for (const stat of rules.derivedStats) {
    derived[stat.id] = evaluateFormula(stat.formula, {
      attrs: entity.stats,
      resources: entity.resources ?? {},
      vars: entity.vars ?? {},
      base: rules.defenseSystem?.baseValue ?? 0
    });
  }
  return derived;
}

function roleThreat(adversary, rules, partyTier = 1) {
  const balance = rules.encounterBalance;
  if (!balance || balance.type !== 'threatBudget') return 0;
  const role = balance.roles.find((r) => r.id === adversary.roleId) ?? balance.roles[0];
  const deltaTier = (adversary.tier ?? partyTier) - partyTier;
  let threat = role.baseThreat;

  if (balance.scaling.method === 'linear') {
    const mult = deltaTier >= 0 ? 1 + (balance.scaling.increaseMultiplierPerTier ?? 0.2) * deltaTier : 1 - (balance.scaling.decreaseMultiplierPerTier ?? 0.2) * Math.abs(deltaTier);
    threat *= Math.max(mult, 0.1);
  }
  if (balance.scaling.method === 'exponential') {
    const mult = deltaTier >= 0 ? Math.pow(balance.scaling.increaseMultiplierPerTier ?? 1.2, deltaTier) : Math.pow(balance.scaling.decreaseMultiplierPerTier ?? 0.8, Math.abs(deltaTier));
    threat *= mult;
  }
  if (balance.scaling.method === 'table') {
    const row = balance.scaling.table?.find((entry) => entry.deltaTier === deltaTier && entry.roleId === role.id);
    if (row) threat = row.threat;
  }

  return roundByMode(threat, balance.scaling.rounding);
}

export function computeEncounterBudget(scene, rules, content) {
  const balance = rules.encounterBalance;
  if (!balance || balance.type !== 'threatBudget') return { type: balance?.type ?? 'none', target: 0, total: 0, delta: 0, breakdown: [] };

  const targetBase = balance.baselineTarget.method === 'partySize'
    ? (scene.party.size * (balance.baselineTarget.perPC ?? 1))
    : scene.party.tier ?? 1;
  const band = balance.difficultyBands.find((d) => d.id === (scene.difficultyBandId ?? balance.difficultyBands[0].id)) ?? balance.difficultyBands[0];
  const target = targetBase * band.multiplier;

  const breakdown = (scene.combat?.adversaries ?? []).map((a) => {
    const profile = content.adversaries.find((p) => p.id === a.profileId);
    const unitThreat = roleThreat({ ...profile, tier: a.tierOverride ?? profile?.tier }, rules, scene.party.tier ?? 1);
    const subtotal = unitThreat * a.count;
    return { profileId: a.profileId, unitThreat, count: a.count, subtotal };
  });

  const total = breakdown.reduce((acc, item) => acc + item.subtotal, 0);
  return { type: 'threatBudget', target, total, delta: total - target, breakdown };
}

export function suggestAdjustments(budgetResult, rules) {
  if (budgetResult.type !== 'threatBudget') return [];
  const bands = rules.encounterBalance?.difficultyBands ?? [];
  if (Math.abs(budgetResult.delta) < 0.01) return ['Encounter budget is on target.'];
  if (budgetResult.delta > 0) {
    return [`Over budget by ${budgetResult.delta.toFixed(2)} threat. Remove one standard adversary or lower tier.`];
  }
  const next = bands.find((b) => b.multiplier > 1);
  return [`Under budget by ${Math.abs(budgetResult.delta).toFixed(2)} threat. Add a role or move to ${next?.label ?? 'a harder'} band.`];
}
