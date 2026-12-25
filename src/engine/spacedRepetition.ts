import type { ConceptMasteryState, PlayerProgress, QuizQuestion } from '../types/game';

const STORAGE_KEY = 'autonomous_nexus_save_v1';

export function createInitialProgress(): PlayerProgress {
  return {
    currentRealmId: 1,
    unlockedRealmIds: [1],
    completedRealmIds: [],
    syncedBeaconIds: [],
    collectedShardIds: [],
    completedLabRealmIds: [],
    completedEchoIds: [],
    conceptMastery: {},
    xp: 0,
    streak: 0,
    bestStreak: 0,
    totalQuestionsAnswered: 0,
    totalQuestionsCorrect: 0,
    startedAt: Date.now(),
    grandArchitectUnlocked: false,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...createInitialProgress(),
      ...parsed,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgress(): PlayerProgress {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  return fresh;
}

/**
 * SM-2 adapted for a 2–3 day intensive mastery campaign:
 * - First correct review schedules next check in ~20 minutes (0.33h)
 * - Second correct review: ~4 hours
 * - Third correct review: ~16 hours
 * - Subsequent reviews scale by easeFactor (up to 48+ hours)
 * - Incorrect review resets interval to 5 minutes so the concept resurfaces quickly!
 */
export function recordConceptReview(
  existing: ConceptMasteryState | undefined,
  conceptId: string,
  correct: boolean,
  qualityBoost = 0 // e.g., +10 for lab or echo reinforcement
): ConceptMasteryState {
  const now = Date.now();
  const prev: ConceptMasteryState = existing ?? {
    conceptId,
    mastery: 0,
    easeFactor: 2.5,
    intervalHours: 0,
    repetitions: 0,
    lastReviewedAt: now,
    nextReviewAt: now,
    correctCount: 0,
    attemptCount: 0,
  };

  const quality = correct ? 5 : 2;
  let easeFactor = prev.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easeFactor = Math.max(1.3, Math.min(3.0, easeFactor));

  let repetitions = prev.repetitions;
  let intervalHours = prev.intervalHours;
  let mastery = prev.mastery;

  if (correct) {
    repetitions += 1;
    if (repetitions === 1) intervalHours = 0.25; // 15 min
    else if (repetitions === 2) intervalHours = 3; // 3 hours
    else if (repetitions === 3) intervalHours = 12; // 12 hours
    else intervalHours = Math.min(72, Math.round(prev.intervalHours * easeFactor * 10) / 10);

    const delta = repetitions === 1 ? 45 : repetitions === 2 ? 28 : 20;
    mastery = Math.min(100, mastery + delta + qualityBoost);
  } else {
    repetitions = 0;
    intervalHours = 0.05; // 3 min rapid re-drill
    mastery = Math.max(15, mastery - 12);
  }

  return {
    conceptId,
    mastery,
    easeFactor,
    intervalHours,
    repetitions,
    lastReviewedAt: now,
    nextReviewAt: now + intervalHours * 3600 * 1000,
    correctCount: prev.correctCount + (correct ? 1 : 0),
    attemptCount: prev.attemptCount + 1,
  };
}

/**
 * Passive reinforcement from collecting Memory Shards in the 3D world
 */
export function reinforceConceptFromShard(
  existing: ConceptMasteryState | undefined,
  conceptId: string
): ConceptMasteryState {
  const now = Date.now();
  const prev: ConceptMasteryState = existing ?? {
    conceptId,
    mastery: 0,
    easeFactor: 2.5,
    intervalHours: 0.2,
    repetitions: 0,
    lastReviewedAt: now,
    nextReviewAt: now + 10 * 60 * 1000,
    correctCount: 0,
    attemptCount: 0,
  };
  return {
    ...prev,
    mastery: Math.min(100, prev.mastery + 15),
    lastReviewedAt: now,
  };
}

export function getDueConceptIds(progress: PlayerProgress, now = Date.now()): string[] {
  return Object.values(progress.conceptMastery)
    .filter((c) => c.attemptCount > 0 && (c.nextReviewAt <= now || c.mastery < 75))
    .sort((a, b) => a.mastery - b.mastery || a.nextReviewAt - b.nextReviewAt)
    .map((c) => c.conceptId);
}

export function getOverallMastery(progress: PlayerProgress, totalConcepts: number): number {
  if (totalConcepts === 0) return 0;
  const sum = Object.values(progress.conceptMastery).reduce((acc, c) => acc + c.mastery, 0);
  return Math.round(sum / totalConcepts);
}

export function getRealmMastery(
  progress: PlayerProgress,
  realmConceptIds: string[]
): number {
  if (realmConceptIds.length === 0) return 0;
  const sum = realmConceptIds.reduce(
    (acc, id) => acc + (progress.conceptMastery[id]?.mastery ?? 0),
    0
  );
  return Math.round(sum / realmConceptIds.length);
}

export function getArchitectRank(xp: number, completedRealms: number): string {
  if (completedRealms >= 8) return 'L5 Grand Autonomous Architect';
  if (completedRealms >= 6 || xp >= 3600) return 'L4 Cognitive Systems Master';
  if (completedRealms >= 4 || xp >= 2400) return 'L3 Intent Orchestrator';
  if (completedRealms >= 2 || xp >= 1200) return 'L2 Closed-Loop Engineer';
  if (completedRealms >= 1 || xp >= 450) return 'L1 Assisted Operator';
  return 'L0 Manual Initiate';
}

/**
 * Selects a balanced set of questions mixing current realm + spaced-repetition callbacks from earlier realms
 */
export function buildGateQuestions(
  realmId: number,
  allQuestions: QuizQuestion[],
  progress: PlayerProgress,
  count = 5
): QuizQuestion[] {
  const currentPool = shuffle(allQuestions.filter((q) => q.realmId === realmId));
  const earlierPool = allQuestions.filter((q) => q.realmId < realmId);

  // Prioritize weakest / due concepts from earlier realms for Spiral Repetition!
  const sortedEarlier = [...earlierPool].sort((a, b) => {
    const mA = progress.conceptMastery[a.conceptId]?.mastery ?? 0;
    const mB = progress.conceptMastery[b.conceptId]?.mastery ?? 0;
    return mA - mB;
  });

  const spiralCount = realmId === 1 ? 0 : realmId === 8 ? 3 : 2;
  const currentCount = count - spiralCount;

  const picked: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  for (const q of currentPool) {
    if (picked.length >= currentCount) break;
    if (!usedIds.has(q.id)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  for (const q of sortedEarlier) {
    if (picked.length >= count) break;
    if (!usedIds.has(q.id)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  // Fallback fill if needed
  for (const q of currentPool) {
    if (picked.length >= count) break;
    if (!usedIds.has(q.id)) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  return shuffle(picked);
}

export function buildSpacedReviewQuestions(
  allQuestions: QuizQuestion[],
  progress: PlayerProgress,
  count = 4
): QuizQuestion[] {
  const dueIds = new Set(getDueConceptIds(progress));
  const unlockedRealms = new Set(progress.unlockedRealmIds);

  const eligible = allQuestions.filter((q) => unlockedRealms.has(q.realmId));
  const prioritized = [...eligible].sort((a, b) => {
    const aDue = dueIds.has(a.conceptId) ? 0 : 1;
    const bDue = dueIds.has(b.conceptId) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    const mA = progress.conceptMastery[a.conceptId]?.mastery ?? 50;
    const mB = progress.conceptMastery[b.conceptId]?.mastery ?? 50;
    return mA - mB;
  });

  return shuffle(prioritized.slice(0, Math.min(count * 2, prioritized.length))).slice(0, count);
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
