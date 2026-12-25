# AUTONOMOUS NEXUS — 3D Autonomous Networks Mastery Game

An interactive **3D single-persona exploration game** built with **Three.js, React, and TypeScript** designed to take you from **first principles (L0)** to **complete mastery (L5)** of the entire **TM Forum Autonomous Networks** specification suite across a finite, completable multi-day campaign.

## Built Around All 10 TM Forum Specifications

| Realm | 3D World | Core TM Forum Specs Covered | Hands-On Engineering Lab |
|---|---|---|---|
| **1. Foundations Citadel** | L0→L1 Switchboard Awakening | `IG1218`, `IG1230 §1–2`, `IG1260` | Autonomy Slider & 4 A’s Calibrator |
| **2. The Three-Layer Spire** | 3-Tier Glass Spire (`I1–I3`, `F1–F3`, `K1–K3`) | `IG1251`, `IG1218 §4`, `IG1230 §3 & §5` | 9-Reference-Point Packet Router |
| **3. The Closed-Loop Foundry** | Rotating Cognitive Torus Rings | `IG1230 §7–9`, `IG1218 §4.3.4/4.3.6` | Closed-Loop Alarm Storm Healer |
| **4. The Evaluation Observatory** | 6-Tier L0–L5 Rings & DIKW Pyramid | `IG1252`, `IG1230 §4`, `IG1218 §4.2` | IG1252 Method 1 & Method 2 (`L_base + L_extra`) Forge |
| **5. The Intent Nexus** | Declarative Goal Sphere & DIDDO Plaza | `IG1253 §1–10, §16–18`, `IG1230 §6` | Intent Lifecycle & Conflict Resolver |
| **6. The Ontology Sanctum** | 3D RDF Knowledge Graph Cathedral | `TR292`, `IG1253A`, `IG1253 §13–15, §19` | TIO v3.6.0 TURTLE RDF Graph Builder |
| **7. Telemetry & Registry Hub** | Orbital Registry Dish & Mirror Beams | `TR290B`, `IG1253D`, `IG1253A §3` | Registry Discovery & Intent Report Mirror Inspector |
| **8. L5 Singularity Citadel** | Golden-Cyan E2E Metropolis Finale | **All 10 TM Forum Specs Unified** | L5 Smart City Remote Surgery Crisis Orchestrator |

## "Repetition Everywhere" Mastery Engine

Every Realm is densely populated so concepts continuously reinforce long-term memory as you explore:
- **32 Knowledge Beacons**: First-principles explanations, formulas, telecom examples, mnemonics, and mandatory Active Recall sync checks.
- **48 Floating Memory Shards (Echo Orbs)**: Walk through or click glowing crystals scattered across every arena for instant flashcard reinforcement + XP.
- **32 3D Holographic Billboards**: Visual cheat-sheets of reference points, scoring formulas, DIDDO phases, and TURTLE syntax stationed right inside the 3D plazas.
- **7 Spiral Recall Echo Terminals**: Starting in Realm 2, dedicated prior-realm recall pedestals interleave older concepts with new material.
- **SM-2 Spaced-Repetition Drone (AURA)**: Tracks per-concept Mastery % and optimal review intervals in `localStorage` across days; pulses amber whenever reviews are due (`Press R`).
- **8 Mastery Gate Trials**: Each Stage Portal requires synchronizing all Realm Beacons + completing the Hands-On Lab + passing a ≥80% Mastery Gate Trial mixing current Realm concepts and spaced-repetition callbacks.

## Controls

- **`WASD` / Arrow Keys** — Walk / Explore (3rd-person avatar with toggleable 1st-person)
- **Mouse Drag** — Look / Orbit camera (`Scroll` to zoom, `[` / `]` or `Q` to rotate on trackpad)
- **Click any 3D Node / Minimap Dot** — Auto-walk straight to it and interact
- **`Shift`** — Hover-Boost Sprint | **`Space`** — Jump
- **`E`** — Interact with nearby Beacon, Lab Console, Spiral Echo, or Portal
- **`R`** — Trigger AURA Spaced-Repetition Pulse Recall
- **`M`** — World Atlas & Fast Travel | **`C`** — Searchable Mastery Codex | **`V`** — Toggle 3rd/1st Person

## Run Locally

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
npm run preview
```
