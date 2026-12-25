import React from 'react';
import { CheckCircle2, Compass, Lock, Sparkles, X, MapPin } from 'lucide-react';
import { REALMS } from '../data/curriculum';
import type { PlayerProgress } from '../types/game';
import { getRealmMastery } from '../engine/spacedRepetition';

interface WorldAtlasModalProps {
  progress: PlayerProgress;
  onSelectRealm: (realmId: number) => void;
  onClose: () => void;
}

export const WorldAtlasModal: React.FC<WorldAtlasModalProps> = ({
  progress,
  onSelectRealm,
  onClose,
}) => {
  const syncedSet = new Set(progress.syncedBeaconIds);
  const collectedSet = new Set(progress.collectedShardIds);

  return (
    <div className="modal-backdrop">
      <div className="glass-modal modal-card modal-card-wide animate-slide-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <div className="font-mono" style={{ fontSize: '0.73rem', color: '#38bdf8' }}>
              WORLD ATLAS · 8-REALM FINITE MASTERY CAMPAIGN
            </div>
            <h2 className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>
              Autonomous Nexus Archipelago
            </h2>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '7px' }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: '0.86rem', color: '#94a3b8', marginBottom: '16px' }}>
          Conquer each Realm’s Knowledge Beacons, Interactive Lab, and Mastery Gate Trial (≥80%) to unlock the next stage. Revisit any unlocked Realm anytime to harvest Echo Shards and strengthen spaced-repetition recall!
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '12px' }}>
          {REALMS.map((r) => {
            const unlocked = progress.unlockedRealmIds.includes(r.id);
            const completed = progress.completedRealmIds.includes(r.id);
            const current = progress.currentRealmId === r.id;
            const bDone = r.beacons.filter((b) => syncedSet.has(b.id)).length;
            const sDone = r.shards.filter((s) => collectedSet.has(s.id)).length;
            const labDone = progress.completedLabRealmIds.includes(r.id);
            const mastery = getRealmMastery(
              progress,
              r.beacons.map((b) => b.id)
            );

            return (
              <div
                key={r.id}
                style={{
                  borderRadius: '14px',
                  padding: '14px',
                  background: current
                    ? `${r.theme.primaryColor}20`
                    : unlocked
                    ? 'rgba(15,23,42,0.78)'
                    : 'rgba(15,23,42,0.42)',
                  border: `1.5px solid ${
                    current
                      ? r.theme.accentColor
                      : completed
                      ? 'rgba(16,185,129,0.55)'
                      : unlocked
                      ? 'rgba(148,163,184,0.28)'
                      : 'rgba(71,85,105,0.25)'
                  }`,
                  opacity: unlocked ? 1 : 0.62,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                    <span className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: r.theme.accentColor }}>
                      REALM {r.id} · {r.levelBadge}
                    </span>
                    {completed ? (
                      <CheckCircle2 size={16} color="#10b981" />
                    ) : unlocked ? (
                      current ? (
                        <MapPin size={16} color={r.theme.accentColor} />
                      ) : (
                        <Compass size={16} color="#38bdf8" />
                      )
                    ) : (
                      <Lock size={15} color="#64748b" />
                    )}
                  </div>
                  <h3 className="font-display" style={{ fontSize: '1.04rem', fontWeight: 700 }}>
                    {r.name}
                  </h3>
                  <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '3px', lineHeight: 1.4 }}>
                    {r.subtitle}
                  </p>
                  <div className="font-mono" style={{ fontSize: '0.68rem', color: '#7dd3fc', marginTop: '6px' }}>
                    {r.specDocs.join(' · ')}
                  </div>
                </div>

                <div>
                  <div
                    className="font-mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.71rem',
                      color: '#cbd5e1',
                      marginBottom: '6px',
                    }}
                  >
                    <span>Beacons {bDone}/{r.beacons.length}</span>
                    <span>Lab {labDone ? '✓' : '—'}</span>
                    <span style={{ color: '#fde047' }}>
                      <Sparkles size={10} style={{ display: 'inline' }} /> {sDone}/{r.shards.length}
                    </span>
                    <span style={{ color: '#34d399' }}>{mastery}%</span>
                  </div>

                  <button
                    disabled={!unlocked}
                    onClick={() => onSelectRealm(r.id)}
                    className={`btn ${current ? 'btn-emerald' : unlocked ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ width: '100%', padding: '7px', fontSize: '0.8rem' }}
                  >
                    {current ? 'Currently Exploring' : unlocked ? `Teleport to Realm ${r.id}` : `Complete Realm ${r.id - 1} Gate to Unlock`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
