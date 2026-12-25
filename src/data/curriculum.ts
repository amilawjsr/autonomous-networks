import type { ConceptBeacon, QuizQuestion, RealmData } from '../types/game';
import { REALMS_PART_1 } from './curriculumPart1';
import { REALMS_PART_2 } from './curriculumPart2';

export const REALMS: RealmData[] = [...REALMS_PART_1, ...REALMS_PART_2];

export const ALL_BEACONS: ConceptBeacon[] = REALMS.flatMap((r) => r.beacons);

export const ALL_QUESTIONS: QuizQuestion[] = REALMS.flatMap((r) => [
  ...r.beacons.map((b) => b.quickCheck),
  ...r.extraQuestions,
]);

export const TOTAL_SHARDS = REALMS.reduce((acc, r) => acc + r.shards.length, 0);

export function getRealmById(id: number): RealmData {
  return REALMS.find((r) => r.id === id) ?? REALMS[0];
}

export function getBeaconById(id: string): ConceptBeacon | undefined {
  return ALL_BEACONS.find((b) => b.id === id);
}
