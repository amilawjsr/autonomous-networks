import React, { useMemo, useState } from 'react';
import { BookOpen, RotateCcw, Search, X } from 'lucide-react';
import { ALL_BEACONS, REALMS } from '../data/curriculum';
import type { PlayerProgress } from '../types/game';

interface CodexModalProps {
  progress: PlayerProgress;
  onResetProgress: () => void;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  progress,
  onResetProgress,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [realmFilter, setRealmFilter] = useState<number>(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_BEACONS.filter((b) => {
      if (realmFilter !== 0 && b.realmId !== realmFilter) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.specRef.toLowerCase().includes(q) ||
        b.mnemonic.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q)
      );
    });
  }, [query, realmFilter]);

  return (
    <div className="modal-backdrop">
      <div className="glass-modal modal-card modal-card-wide animate-slide-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <div className="font-mono" style={{ fontSize: '0.73rem', color: '#c084fc', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <BookOpen size={13} /> AUTONOMOUS NETWORKS MASTERY CODEX · ALL 10 TM FORUM SPECS
            </div>
            <h2 className="font-display" style={{ fontSize: '1.42rem', fontWeight: 700 }}>
              Knowledge Vault & Spaced-Repetition Memory Strength
            </h2>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '7px' }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Search + Realm Filter */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search IG1251, I3, L_base, TURTLE, icm:result..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: '10px',
                background: 'rgba(15,23,42,0.85)',
                border: '1px solid rgba(148,163,184,0.28)',
                color: '#f8fafc',
                fontSize: '0.85rem',
                outline: 'none',
              }}
            />
          </div>
          <select
            value={realmFilter}
            onChange={(e) => setRealmFilter(Number(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '10px',
              background: 'rgba(15,23,42,0.9)',
              border: '1px solid rgba(148,163,184,0.28)',
              color: '#f8fafc',
              fontSize: '0.84rem',
            }}
          >
            <option value={0}>All 8 Realms ({ALL_BEACONS.length} Core Concepts)</option>
            {REALMS.map((r) => (
              <option key={r.id} value={r.id}>
                Realm {r.id}: {r.name}
              </option>
            ))}
          </select>
        </div>

        {/* Concept Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '56vh', overflowY: 'auto', paddingRight: '4px' }}>
          {filtered.map((b) => {
            const state = progress.conceptMastery[b.id];
            const mastery = state?.mastery ?? 0;
            const unlocked = progress.unlockedRealmIds.includes(b.realmId);
            const synced = progress.syncedBeaconIds.includes(b.id);
            const isDue = state && state.attemptCount > 0 && state.nextReviewAt <= Date.now();

            return (
              <div
                key={b.id}
                style={{
                  borderRadius: '12px',
                  padding: '12px 14px',
                  background: 'rgba(15,23,42,0.75)',
                  border: `1px solid ${synced ? 'rgba(16,185,129,0.4)' : 'rgba(148,163,184,0.2)'}`,
                  opacity: unlocked ? 1 : 0.55,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <span className="font-mono" style={{ fontSize: '0.7rem', color: '#38bdf8', marginRight: '8px' }}>
                      R{b.realmId} · {b.specRef}
                    </span>
                    <strong style={{ fontSize: '0.94rem' }}>{b.title}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {isDue && (
                      <span className="font-mono" style={{ fontSize: '0.68rem', color: '#fbbf24', background: 'rgba(245,158,11,0.16)', padding: '2px 7px', borderRadius: '99px' }}>
                        DUE FOR RECALL
                      </span>
                    )}
                    <span className="font-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: mastery >= 75 ? '#34d399' : '#38bdf8' }}>
                      {mastery}%
                    </span>
                  </div>
                </div>

                {/* Mastery bar */}
                <div style={{ height: '4px', borderRadius: '99px', background: 'rgba(30,41,59,0.9)', margin: '7px 0', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${mastery}%`,
                      height: '100%',
                      background: mastery >= 75 ? '#10b981' : '#38bdf8',
                    }}
                  />
                </div>

                {unlocked ? (
                  <>
                    <p style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>{b.summary}</p>
                    <p className="font-mono" style={{ fontSize: '0.75rem', color: '#fde047', marginTop: '5px' }}>
                      Anchor: {b.mnemonic}
                    </p>
                  </>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                    Unlock Realm {b.realmId} to reveal this concept’s full Codex entry.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer stats + Reset */}
        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid rgba(148,163,184,0.18)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '0.8rem',
            color: '#94a3b8',
          }}
        >
          <span className="font-mono">
            Accuracy: {progress.totalQuestionsCorrect}/{progress.totalQuestionsAnswered} (
            {progress.totalQuestionsAnswered > 0
              ? Math.round((progress.totalQuestionsCorrect / progress.totalQuestionsAnswered) * 100)
              : 0}
            %) · Best Streak: {progress.bestStreak}
          </span>

          {!confirmReset ? (
            <button onClick={() => setConfirmReset(true)} className="btn btn-ghost" style={{ fontSize: '0.76rem', color: '#fda4af' }}>
              <RotateCcw size={13} /> Reset Campaign Progress
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <span style={{ color: '#fda4af' }}>Erase all saved mastery?</span>
              <button
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="btn btn-amber"
                style={{ fontSize: '0.75rem', padding: '5px 10px' }}
              >
                Confirm Reset
              </button>
              <button onClick={() => setConfirmReset(false)} className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '5px 10px' }}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
