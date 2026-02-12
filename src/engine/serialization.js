import { computeDerivedStats } from './computation.js';

export function exportScene(scene, format, deps = {}) {
  if (format === 'json') return JSON.stringify(scene, null, 2);
  if (format === 'print') {
    return `<!doctype html><html><head><title>${scene.title}</title></head><body><h1>${scene.title}</h1><pre>${JSON.stringify(scene, null, 2)}</pre></body></html>`;
  }
  if (format === 'vtt') {
    return JSON.stringify(toVttPayload(scene, deps.rules, deps.content), null, 2);
  }
  throw new Error(`Unsupported format: ${format}`);
}

export function importScene(serialized) {
  return JSON.parse(serialized);
}

export function toVttPayload(scene, rules, content) {
  const entities = (scene.combat?.adversaries ?? []).flatMap((adversary) => {
    const profile = content.adversaries.find((a) => a.id === adversary.profileId);
    if (!profile) return [];
    return Array.from({ length: adversary.count }).map((_, idx) => ({
      id: `${profile.id}-${idx + 1}`,
      name: profile.name,
      type: 'npc',
      stats: profile.stats,
      derived: computeDerivedStats({ stats: profile.stats }, rules),
      actions: profile.actions,
      tags: profile.tags
    }));
  });

  return {
    schemaVersion: '1.0',
    scene: { id: scene.id, title: scene.title, sceneTypeId: scene.sceneTypeId },
    entities,
    pacing: {
      turnModel: rules.turnModel,
      narrativeMechanic: rules.narrativeMechanic
    },
    progressTrack: scene.progress ?? null
  };
}
