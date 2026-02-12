import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  evaluateFormula,
  computeEncounterBudget,
  generateScene,
  exportScene,
  importScene,
  renameDefenseLabel,
  computeDerivedStats
} from '../src/engine/index.js';

const rules = JSON.parse(fs.readFileSync(new URL('../data/rules-pack.json', import.meta.url)));
const content = JSON.parse(fs.readFileSync(new URL('../data/content-pack.json', import.meta.url)));

test('formula evaluation supports references and functions', () => {
  const value = evaluateFormula('clamp(base + might * 2 + floor(guard/2), 0, 20)', {
    base: 10,
    attrs: { might: 3 },
    resources: { guard: 5 }
  });
  assert.equal(value, 18);
});

test('threat scaling calculates encounter budget', () => {
  const scene = {
    party: { size: 4, tier: 1 },
    difficultyBandId: 'normal',
    combat: { adversaries: [{ profileId: 'enforcer', count: 2 }] }
  };
  const budget = computeEncounterBudget(scene, rules, content);
  assert.equal(budget.type, 'threatBudget');
  assert.equal(budget.target, 4);
  assert.ok(budget.total > 0);
});

test('scene generation creates combat and progress scenes', () => {
  const combat = generateScene({ rules, content, sceneTypeId: 'combat', party: { size: 4, tier: 1 } });
  const progress = generateScene({ rules, content, sceneTypeId: 'progress', party: { size: 4, tier: 2 } });
  assert.equal(combat.sceneTypeId, 'combat');
  assert.ok(combat.combat?.adversaries?.length);
  assert.equal(progress.sceneTypeId, 'progress');
  assert.ok(progress.progress?.successTarget);
});

test('import/export roundtrip preserves scene structure', () => {
  const scene = generateScene({ rules, content, sceneTypeId: 'combat', party: { size: 4, tier: 1 } });
  const serialized = exportScene(scene, 'json');
  const parsed = importScene(serialized);
  assert.equal(parsed.id, scene.id);
  assert.equal(parsed.sceneTypeId, scene.sceneTypeId);
});

test('defense rename propagates to ui labels and derived stat labels', () => {
  const updated = renameDefenseLabel(rules, 'defense_body', 'Fortitude');
  const defense = updated.derivedStats.find((d) => d.id === 'defense_body');
  assert.equal(defense.label, 'Fortitude');
  assert.equal(updated.ui.labels.defense_body, 'Fortitude');

  const derived = computeDerivedStats({ stats: { might: 2, agility: 2, focus: 1 }, resources: { guard: 4 } }, updated);
  assert.ok(typeof derived.defense_body === 'number');
});
