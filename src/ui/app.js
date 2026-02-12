import {
  validateRulesPack,
  validateContentPack,
  generateScene,
  exportScene,
  renameDefenseLabel
} from '../engine/index.js';

const state = {
  rules: null,
  content: null,
  scene: null
};

const rulesMetaEl = document.querySelector('#rules-meta');
const defenseIdEl = document.querySelector('#defense-id');
const defenseLabelEl = document.querySelector('#defense-label');
const sceneOutputEl = document.querySelector('#scene-output');
const exportOutputEl = document.querySelector('#export-output');
const step2StatusEl = document.querySelector('#step-2-status');

const createCombatBtn = document.querySelector('#create-combat');
const createProgressBtn = document.querySelector('#create-progress');

function setStep2Ready(ready) {
  createCombatBtn.disabled = !ready;
  createProgressBtn.disabled = !ready;
  step2StatusEl.textContent = ready
    ? 'Rules loaded. Choose a scene type to generate.'
    : 'Waiting for Rules Pack to load…';
}

async function loadPacks() {
  const [rules, content] = await Promise.all([
    fetch('./data/rules-pack.json').then((r) => r.json()),
    fetch('./data/content-pack.json').then((r) => r.json())
  ]);

  const rulesValidation = validateRulesPack(rules);
  const contentValidation = validateContentPack(content);
  if (!rulesValidation.valid || !contentValidation.valid) {
    rulesMetaEl.textContent = [...rulesValidation.errors, ...contentValidation.errors].join('\n');
    setStep2Ready(false);
    return;
  }

  state.rules = rules;
  state.content = content;
  renderRulesMeta();
  setStep2Ready(true);
}

function renderRulesMeta() {
  rulesMetaEl.textContent = `${state.rules.meta.name} v${state.rules.meta.version}`;
  defenseIdEl.innerHTML = '';
  for (const defenseId of state.rules.defenseSystem?.defenseIds ?? []) {
    const option = document.createElement('option');
    option.value = defenseId;
    option.textContent = state.rules.ui?.labels?.[defenseId] ?? defenseId;
    defenseIdEl.appendChild(option);
  }
}

function renderScene() {
  sceneOutputEl.textContent = state.scene ? JSON.stringify(state.scene, null, 2) : 'No scene yet';
}

document.querySelector('#rename-defense').addEventListener('click', () => {
  if (!state.rules) return;
  state.rules = renameDefenseLabel(state.rules, defenseIdEl.value, defenseLabelEl.value.trim() || defenseIdEl.value);
  renderRulesMeta();
  if (state.scene) renderScene();
});

createCombatBtn.addEventListener('click', () => {
  state.scene = generateScene({
    rules: state.rules,
    content: state.content,
    sceneTypeId: 'combat',
    party: { size: 4, tier: 1 }
  });
  renderScene();
});

createProgressBtn.addEventListener('click', () => {
  state.scene = generateScene({
    rules: state.rules,
    content: state.content,
    sceneTypeId: 'progress',
    party: { size: 4, tier: 2 }
  });
  renderScene();
});

function handleExport(format) {
  if (!state.scene) return;
  exportOutputEl.textContent = exportScene(state.scene, format, state);
}

document.querySelector('#export-json').addEventListener('click', () => handleExport('json'));
document.querySelector('#export-print').addEventListener('click', () => handleExport('print'));
document.querySelector('#export-vtt').addEventListener('click', () => handleExport('vtt'));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

setStep2Ready(false);
loadPacks();
renderScene();
