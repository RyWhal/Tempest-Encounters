# Tempest Encounters — Narrative Encounter Engine

A static, offline-first, system-agnostic encounter generation engine driven entirely by JSON rules/content packs.

## Features

- Safe formula evaluator (no `eval`) with arithmetic, parentheses, and utility functions.
- Rules Pack and Content Pack validation.
- Derived stat computation.
- Threat-budget encounter balancing.
- Combat/progress scene generation.
- Scene section regeneration.
- Export formats: JSON, printable HTML, and VTT payload.
- UI defense label rename flow with propagation.
- Guided 3-step UI workflow:
  1. Load rules pack
  2. Generate scene
  3. Review/export
- Service worker for offline caching.

## Run

```bash
npm test
npm run start
```

Then open <http://localhost:4173>.
