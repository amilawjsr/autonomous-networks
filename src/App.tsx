import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_QUESTIONS,
  getBeaconById,
  getRealmById,
} from './data/curriculum';
import type {
  InteractiveTarget,
  MemoryShard,
  MinimapState,
  PlayerProgress,
  QuizQuestion,
} from './types/game';
import {
  buildGateQuestions,
  buildSpacedReviewQuestions,
  getDueConceptIds,
  loadProgress,
  recordConceptReview,
  reinforceConceptFromShard,
  resetProgress,
  saveProgress,
  shuffle,
} from './engine/spacedRepetition';
import { World3D } from './engine/World3D';
import { soundEngine } from './engine/audio';
import { HUD } from './components/HUD';
import { BeaconModal } from './components/BeaconModal';
import { InteractiveLabModal } from './components/InteractiveLabModal';
import { MasteryTrialModal, type TrialMode } from './components/MasteryTrialModal';
import { WorldAtlasModal } from './components/WorldAtlasModal';
import { CodexModal } from './components/CodexModal';
import { VictoryModal } from './components/VictoryModal';
import { WelcomeOverlay } from './components/WelcomeOverlay';

type ActiveModal =
  | { kind: 'welcome'; isHelp?: boolean }
  | { kind: 'beacon'; beaconId: string }
  | { kind: 'lab' }
  | {
      kind: 'trial';
      mode: TrialMode;
      title: string;
      subtitle: string;
      questions: QuizQuestion[];
      passThreshold: number;
      echoId?: string;
    }
  | { kind: 'atlas' }
  | { kind: 'codex' }
  | { kind: 'victory' }
  | null;

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<World3D | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  const [activeModal, setActiveModal] = useState<ActiveModal>({ kind: 'welcome' });
  const [nearbyTarget, setNearbyTarget] = useState<InteractiveTarget | null>(null);
  const [minimap, setMinimap] = useState<MinimapState>({ playerX: 0, playerZ: 22, playerYaw: 0 });
  const [firstPerson, setFirstPerson] = useState(false);
  const [muted, setMuted] = useState(false);
  const [shardToast, setShardToast] = useState<MemoryShard | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const shardTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const currentRealm = useMemo(
    () => getRealmById(progress.currentRealmId),
    [progress.currentRealmId]
  );

  const dueConceptIds = useMemo(() => getDueConceptIds(progress), [progress]);

  // Persist progress on every change & sync 3D world indicators
  useEffect(() => {
    saveProgress(progress);
    worldRef.current?.syncProgress(progress);
    worldRef.current?.setDueReviewAlert(dueConceptIds.length > 0);
  }, [progress, dueConceptIds.length]);

  const showNotice = useCallback((msg: string) => {
    setNoticeBanner(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeBanner(null), 3600);
  }, []);

  // Interaction handler from 3D world (E key or Click)
  const handleInteractTarget = useCallback(
    (target: InteractiveTarget) => {
      const p = progressRef.current;
      const realm = getRealmById(p.currentRealmId);

      if (target.kind === 'beacon') {
        setActiveModal({ kind: 'beacon', beaconId: target.id });
      } else if (target.kind === 'lab') {
        setActiveModal({ kind: 'lab' });
      } else if (target.kind === 'echo' && realm.spiralEcho) {
        const targetRealmSet = new Set(realm.spiralEcho.targetRealmIds);
        const pool = shuffle(ALL_QUESTIONS.filter((q) => targetRealmSet.has(q.realmId)));
        const questions = pool.slice(0, Math.min(4, pool.length));
        setActiveModal({
          kind: 'trial',
          mode: 'spiral-echo',
          title: realm.spiralEcho.title,
          subtitle: realm.spiralEcho.subtitle,
          questions,
          passThreshold: 0.5,
          echoId: realm.spiralEcho.id,
        });
      } else if (target.kind === 'portal') {
        const syncedSet = new Set(p.syncedBeaconIds);
        const allBeaconsDone = realm.beacons.every((b) => syncedSet.has(b.id));
        const labDone = p.completedLabRealmIds.includes(realm.id);

        if (!allBeaconsDone || !labDone) {
          soundEngine.playWrong();
          const missingB = realm.beacons.length - realm.beacons.filter((b) => syncedSet.has(b.id)).length;
          const parts: string[] = [];
          if (missingB > 0) parts.push(`${missingB} Beacon${missingB > 1 ? 's' : ''}`);
          if (!labDone) parts.push('the Engineering Lab');
          showNotice(`Gate Sealed! Synchronize ${parts.join(' and ')} first to prove mastery.`);
          return;
        }

        const gateQuestions = buildGateQuestions(realm.id, ALL_QUESTIONS, p, realm.id === 8 ? 6 : 5);
        setActiveModal({
          kind: 'trial',
          mode: 'gate',
          title:
            realm.id === 8
              ? 'L5 Grand Architect Final Mastery Trial'
              : `Realm ${realm.id} Mastery Gate → Unlock Realm ${realm.id + 1}`,
          subtitle:
            realm.id === 1
              ? 'Demonstrate ≥80% mastery of Foundations Citadel to advance!'
              : 'Mixes current Realm mastery + Spiral Recall from earlier Realms (≥80% required)!',
          questions: gateQuestions,
          passThreshold: 0.8,
        });
      }
    },
    [showNotice]
  );

  const handleCollectShard = useCallback((shard: MemoryShard) => {
    setShardToast(shard);
    if (shardTimerRef.current) window.clearTimeout(shardTimerRef.current);
    shardTimerRef.current = window.setTimeout(() => setShardToast(null), 5400);

    setProgress((prev) => {
      if (prev.collectedShardIds.includes(shard.id)) return prev;
      return {
        ...prev,
        collectedShardIds: [...prev.collectedShardIds, shard.id],
        xp: prev.xp + 25,
        conceptMastery: {
          ...prev.conceptMastery,
          [shard.conceptId]: reinforceConceptFromShard(
            prev.conceptMastery[shard.conceptId],
            shard.conceptId
          ),
        },
      };
    });
  }, []);

  // Initialize Three.js World3D once
  useEffect(() => {
    if (!containerRef.current) return;
    const world = new World3D(containerRef.current, {
      onNearbyTargetChange: setNearbyTarget,
      onInteractTarget: handleInteractTarget,
      onCollectShard: handleCollectShard,
      onMinimapUpdate: setMinimap,
    });
    worldRef.current = world;
    world.loadRealm(getRealmById(progressRef.current.currentRealmId), progressRef.current);
    world.setPaused(true);

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, [handleInteractTarget, handleCollectShard]);

  // Pause 3D controls whenever a modal is open
  useEffect(() => {
    worldRef.current?.setPaused(activeModal !== null);
  }, [activeModal]);

  // Switch 3D realm when currentRealmId changes
  const loadedRealmRef = useRef<number>(progress.currentRealmId);
  useEffect(() => {
    if (loadedRealmRef.current !== progress.currentRealmId && worldRef.current) {
      loadedRealmRef.current = progress.currentRealmId;
      worldRef.current.loadRealm(getRealmById(progress.currentRealmId), progressRef.current);
    }
  }, [progress.currentRealmId]);

  // Open AURA spaced repetition pulse
  const openSpacedReview = useCallback(() => {
    const p = progressRef.current;
    const qs = buildSpacedReviewQuestions(ALL_QUESTIONS, p, 4);
    if (qs.length === 0) {
      showNotice('Sync at least 1 Knowledge Beacon first to populate your AURA memory deck!');
      return;
    }
    soundEngine.playInteract();
    setActiveModal({
      kind: 'trial',
      mode: 'aura-spaced',
      title: 'AURA Drone: Spaced-Repetition Pulse Recall',
      subtitle: 'Targets your weakest & due SM-2 concepts across all unlocked Realms!',
      questions: qs,
      passThreshold: 0.5,
    });
  }, [showNotice]);

  // Global hotkeys (M Atlas, C Codex, R Spaced Review, V Camera, Esc Close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Escape' && activeModal) {
        setActiveModal(null);
        return;
      }
      if (activeModal) return;

      if (e.code === 'KeyM') {
        soundEngine.playInteract();
        setActiveModal({ kind: 'atlas' });
      } else if (e.code === 'KeyC') {
        soundEngine.playInteract();
        setActiveModal({ kind: 'codex' });
      } else if (e.code === 'KeyR') {
        openSpacedReview();
      } else if (e.code === 'KeyV') {
        const is1P = worldRef.current?.toggleCameraMode() ?? false;
        setFirstPerson(is1P);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, openSpacedReview]);

  // Beacon completion handler
  const handleBeaconComplete = (beaconId: string, correct: boolean) => {
    setProgress((prev) => {
      const already = prev.syncedBeaconIds.includes(beaconId);
      const nextStreak = correct ? prev.streak + 1 : 0;
      const syncedBeaconIds =
        correct && !already ? [...prev.syncedBeaconIds, beaconId] : prev.syncedBeaconIds;
      const xpGain = correct ? (already ? 35 : 100) : 10;

      return {
        ...prev,
        syncedBeaconIds,
        xp: prev.xp + xpGain,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalQuestionsAnswered: prev.totalQuestionsAnswered + 1,
        totalQuestionsCorrect: prev.totalQuestionsCorrect + (correct ? 1 : 0),
        conceptMastery: {
          ...prev.conceptMastery,
          [beaconId]: recordConceptReview(prev.conceptMastery[beaconId], beaconId, correct),
        },
      };
    });
    setActiveModal(null);
    if (correct) {
      showNotice('Beacon Synchronized! Explore more Beacons, Shards, or launch the Interactive Lab!');
    }
  };

  // Lab completion handler
  const handleLabComplete = (realmId: number) => {
    const realm = getRealmById(realmId);
    setProgress((prev) => {
      const already = prev.completedLabRealmIds.includes(realmId);
      const updatedMastery = { ...prev.conceptMastery };
      // Completing the hands-on lab boosts mastery of every concept in that realm!
      realm.beacons.forEach((b) => {
        updatedMastery[b.id] = reinforceConceptFromShard(updatedMastery[b.id], b.id);
      });
      return {
        ...prev,
        completedLabRealmIds: already
          ? prev.completedLabRealmIds
          : [...prev.completedLabRealmIds, realmId],
        xp: prev.xp + (already ? 50 : 180),
        conceptMastery: updatedMastery,
      };
    });
    setActiveModal(null);
    showNotice(`Realm ${realmId} Engineering Lab Verified! Head north to the Mastery Gate Portal!`);
  };

  // Trial single-question SM-2 recording
  const handleRecordTrialAnswer = (q: QuizQuestion, correct: boolean) => {
    setProgress((prev) => {
      const nextStreak = correct ? prev.streak + 1 : 0;
      return {
        ...prev,
        xp: prev.xp + (correct ? 50 : 5),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        totalQuestionsAnswered: prev.totalQuestionsAnswered + 1,
        totalQuestionsCorrect: prev.totalQuestionsCorrect + (correct ? 1 : 0),
        conceptMastery: {
          ...prev.conceptMastery,
          [q.conceptId]: recordConceptReview(prev.conceptMastery[q.conceptId], q.conceptId, correct),
        },
      };
    });
  };

  // Trial finish handler
  const handleTrialFinish = (passed: boolean) => {
    if (!activeModal || activeModal.kind !== 'trial') {
      setActiveModal(null);
      return;
    }

    if (activeModal.mode === 'spiral-echo' && activeModal.echoId) {
      const echoId = activeModal.echoId;
      setProgress((prev) => ({
        ...prev,
        completedEchoIds: prev.completedEchoIds.includes(echoId)
          ? prev.completedEchoIds
          : [...prev.completedEchoIds, echoId],
        xp: prev.xp + (passed ? 80 : 20),
      }));
      setActiveModal(null);
      showNotice('Spiral Recall Echo Complete! Long-term retention boosted across prior Realms.');
      return;
    }

    if (activeModal.mode === 'gate' && passed) {
      const rId = progressRef.current.currentRealmId;
      const isFinale = rId === 8;

      setProgress((prev) => {
        const completedRealmIds = prev.completedRealmIds.includes(rId)
          ? prev.completedRealmIds
          : [...prev.completedRealmIds, rId];
        const nextId = Math.min(8, rId + 1);
        const unlockedRealmIds = prev.unlockedRealmIds.includes(nextId)
          ? prev.unlockedRealmIds
          : [...prev.unlockedRealmIds, nextId];

        return {
          ...prev,
          completedRealmIds,
          unlockedRealmIds,
          currentRealmId: isFinale ? 8 : nextId,
          xp: prev.xp + 250,
          grandArchitectUnlocked: isFinale ? true : prev.grandArchitectUnlocked,
        };
      });

      if (isFinale) {
        soundEngine.playVictory();
        setActiveModal({ kind: 'victory' });
      } else {
        setActiveModal(null);
        showNotice(`PORTAL JUMP COMPLETE! Welcome to Realm ${rId + 1}: ${getRealmById(rId + 1).name}`);
      }
      return;
    }

    setActiveModal(null);
  };

  const handleSelectRealm = (realmId: number) => {
    soundEngine.playPortalUnlock();
    setProgress((prev) => ({ ...prev, currentRealmId: realmId }));
    setActiveModal(null);
    showNotice(`Teleported to Realm ${realmId}: ${getRealmById(realmId).name}`);
  };

  const handleToggleMute = () => {
    soundEngine.muted = !soundEngine.muted;
    setMuted(soundEngine.muted);
  };

  const handleResetProgress = () => {
    const fresh = resetProgress();
    setProgress(fresh);
    loadedRealmRef.current = 1;
    worldRef.current?.loadRealm(getRealmById(1), fresh);
    setActiveModal(null);
    showNotice('Campaign progress reset. Starting fresh from Realm 1: Foundations Citadel!');
  };

  const activeBeacon =
    activeModal?.kind === 'beacon' ? getBeaconById(activeModal.beaconId) : undefined;

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Fullscreen Three.js 3D Canvas */}
      <div
        ref={containerRef}
        style={{ width: '100%', height: '100%', cursor: activeModal ? 'default' : 'grab' }}
      />

      {/* Live 3D HUD */}
      <HUD
        realm={currentRealm}
        progress={progress}
        nearbyTarget={activeModal ? null : nearbyTarget}
        minimap={minimap}
        dueCount={dueConceptIds.length}
        firstPerson={firstPerson}
        muted={muted}
        shardToast={shardToast}
        onInteract={handleInteractTarget}
        onWalkToId={(id) => worldRef.current?.walkToTargetById(id)}
        onOpenAtlas={() => {
          soundEngine.playInteract();
          setActiveModal({ kind: 'atlas' });
        }}
        onOpenCodex={() => {
          soundEngine.playInteract();
          setActiveModal({ kind: 'codex' });
        }}
        onOpenSpacedReview={openSpacedReview}
        onToggleCamera={() => {
          const is1P = worldRef.current?.toggleCameraMode() ?? false;
          setFirstPerson(is1P);
        }}
        onToggleMute={handleToggleMute}
        onOpenHelp={() => setActiveModal({ kind: 'welcome', isHelp: true })}
      />

      {/* Top-Center Transient Notification Banner */}
      {noticeBanner && (
        <div
          className="glass-modal animate-slide-up font-mono"
          style={{
            position: 'fixed',
            top: '74px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            padding: '9px 18px',
            borderRadius: '99px',
            fontSize: '0.8rem',
            color: '#7dd3fc',
            borderColor: 'rgba(56,189,248,0.55)',
            pointerEvents: 'none',
            textAlign: 'center',
            maxWidth: '90vw',
          }}
        >
          {noticeBanner}
        </div>
      )}

      {/* MODALS */}
      {activeModal?.kind === 'welcome' && (
        <WelcomeOverlay
          progress={progress}
          isHelpMode={activeModal.isHelp}
          onStart={() => {
            soundEngine.playInteract();
            setActiveModal(null);
          }}
        />
      )}

      {activeModal?.kind === 'beacon' && activeBeacon && (
        <BeaconModal
          beacon={activeBeacon}
          masteryPercent={progress.conceptMastery[activeBeacon.id]?.mastery ?? 0}
          alreadySynced={progress.syncedBeaconIds.includes(activeBeacon.id)}
          onComplete={handleBeaconComplete}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'lab' && (
        <InteractiveLabModal
          realm={currentRealm}
          alreadyCompleted={progress.completedLabRealmIds.includes(currentRealm.id)}
          onComplete={handleLabComplete}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'trial' && (
        <MasteryTrialModal
          mode={activeModal.mode}
          title={activeModal.title}
          subtitle={activeModal.subtitle}
          questions={activeModal.questions}
          passThreshold={activeModal.passThreshold}
          onRecordAnswer={handleRecordTrialAnswer}
          onFinish={(passed) => handleTrialFinish(passed)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'atlas' && (
        <WorldAtlasModal
          progress={progress}
          onSelectRealm={handleSelectRealm}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'codex' && (
        <CodexModal
          progress={progress}
          onResetProgress={handleResetProgress}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.kind === 'victory' && (
        <VictoryModal
          progress={progress}
          onContinueExploring={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}

export default App;
