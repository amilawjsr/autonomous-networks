export type LabType =
  | 'autonomy-slider'
  | 'reference-points'
  | 'closed-loop-healer'
  | 'level-scoring'
  | 'intent-lifecycle'
  | 'turtle-builder'
  | 'registry-reporting'
  | 'singularity-crisis';

export interface QuizQuestion {
  id: string;
  conceptId: string;
  realmId: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  specRef: string;
  difficulty: 'foundation' | 'applied' | 'mastery';
}

export interface ConceptBeacon {
  id: string;
  realmId: number;
  title: string;
  shortLabel: string;
  specRef: string;
  position: [number, number, number];
  summary: string;
  firstPrinciples: string[];
  keyFormulaOrModel?: string;
  telecomExample: string;
  mnemonic: string;
  quickCheck: QuizQuestion;
}

export interface MemoryShard {
  id: string;
  realmId: number;
  conceptId: string;
  position: [number, number, number];
  flashTitle: string;
  flashFact: string;
  mnemonicTag: string;
}

export interface HoloBillboard {
  id: string;
  position: [number, number, number];
  rotationY: number;
  header: string;
  lines: string[];
  accentColor: string;
}

export interface SpiralEchoNode {
  id: string;
  realmId: number;
  targetRealmIds: number[];
  title: string;
  subtitle: string;
  position: [number, number, number];
}

export interface RealmTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  gridColor: string;
  floorColor: string;
  architectureStyle:
    | 'citadel'
    | 'three-layer-spire'
    | 'closed-loop-foundry'
    | 'evaluation-observatory'
    | 'intent-nexus'
    | 'ontology-sanctum'
    | 'telemetry-hub'
    | 'singularity-city';
}

export interface RealmData {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  levelBadge: string;
  specDocs: string[];
  description: string;
  estimatedMinutes: number;
  theme: RealmTheme;
  beacons: ConceptBeacon[];
  shards: MemoryShard[];
  billboards: HoloBillboard[];
  spiralEcho?: SpiralEchoNode;
  labType: LabType;
  labTitle: string;
  labSubtitle: string;
  labPosition: [number, number, number];
  portalPosition: [number, number, number];
  extraQuestions: QuizQuestion[];
}

export interface ConceptMasteryState {
  conceptId: string;
  mastery: number; // 0 to 100
  easeFactor: number; // SM-2 EF (default 2.5)
  intervalHours: number; // hours until next review
  repetitions: number;
  lastReviewedAt: number; // epoch ms
  nextReviewAt: number; // epoch ms
  correctCount: number;
  attemptCount: number;
}

export interface PlayerProgress {
  currentRealmId: number;
  unlockedRealmIds: number[];
  completedRealmIds: number[];
  syncedBeaconIds: string[];
  collectedShardIds: string[];
  completedLabRealmIds: number[];
  completedEchoIds: string[];
  conceptMastery: Record<string, ConceptMasteryState>;
  xp: number;
  streak: number;
  bestStreak: number;
  totalQuestionsAnswered: number;
  totalQuestionsCorrect: number;
  startedAt: number;
  grandArchitectUnlocked: boolean;
}

export interface InteractiveTarget {
  kind: 'beacon' | 'lab' | 'portal' | 'echo';
  id: string;
  label: string;
  subtitle: string;
  position: [number, number, number];
  completed?: boolean;
  locked?: boolean;
}

export interface MinimapState {
  playerX: number;
  playerZ: number;
  playerYaw: number;
}
