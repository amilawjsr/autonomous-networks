import React from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  Flame,
  FlaskConical,
  HelpCircle,
  Map,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  CheckCircle2,
  Circle,
  Lock,
} from 'lucide-react';
import type {
  InteractiveTarget,
  MemoryShard,
  MinimapState,
  PlayerProgress,
  RealmData,
} from '../types/game';
import {
  getArchitectRank,
  getOverallMastery,
  getRealmMastery,
} from '../engine/spacedRepetition';
import { ALL_BEACONS, TOTAL_SHARDS } from '../data/curriculum';

interface HUDProps {
  realm: RealmData;
  progress: PlayerProgress;
  nearbyTarget: InteractiveTarget | null;
  minimap: MinimapState;
  dueCount: number;
  firstPerson: boolean;
  muted: boolean;
  shardToast: MemoryShard | null;
  onInteract: (target: InteractiveTarget) => void;
  onWalkToId: (id: string) => void;
  onOpenAtlas: () => void;
  onOpenCodex: () => void;
  onOpenSpacedReview: () => void;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenHelp: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  realm,
  progress,
  nearbyTarget,
  minimap,
  dueCount,
  firstPerson,
  muted,
  shardToast,
  onInteract,
  onWalkToId,
  onOpenAtlas,
  onOpenCodex,
  onOpenSpacedReview,
  onToggleCamera,
  onToggleMute,
  onOpenHelp,
}) => {
  const syncedSet = new Set(progress.syncedBeaconIds);
  const collectedSet = new Set(progress.collectedShardIds);

  const realmBeaconsDone = realm.beacons.filter((b) => syncedSet.has(b.id)).length;
  const realmShardsDone = realm.shards.filter((s) => collectedSet.has(s.id)).length;
  const labDone = progress.completedLabRealmIds.includes(realm.id);
  const portalReady = realmBeaconsDone === realm.beacons.length && labDone;
  const realmCompleted = progress.completedRealmIds.includes(realm.id);

  const overallMastery = getOverallMastery(progress, ALL_BEACONS.length);
  const realmMastery = getRealmMastery(
    progress,
    realm.beacons.map((b) => b.id)
  );
  const rank = getArchitectRank(progress.xp, progress.completedRealmIds.length);

  // Helper to convert 3D world coords (-35..35) to minimap pixel (0..136)
  const toMap = (x: number, z: number) => ({
    left: `${((x + 36) / 72) * 100}%`,
    top: `${((z + 36) / 72) * 100}%`,
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '14px',
      }}
    >
      {/* TOP ROW */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        {/* Left: Realm Banner & Mastery Stats */}
        <div
          className="glass-panel"
          style={{
            pointerEvents: 'auto',
            borderRadius: '14px',
            padding: '10px 16px',
            minWidth: '310px',
            maxWidth: '410px',
            borderColor: `${realm.theme.primaryColor}55`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              className="font-mono"
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '99px',
                background: `${realm.theme.primaryColor}28`,
                color: realm.theme.accentColor,
                border: `1px solid ${realm.theme.primaryColor}66`,
              }}
            >
              REALM {realm.id}/8 · {realm.levelBadge}
            </span>
            <span className="font-mono" style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              {realm.specDocs[0]}
            </span>
          </div>

          <h1 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
            {realm.name}
          </h1>
          <p style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>{rank}</p>

          <div style={{ display: 'flex', gap: '14px', marginTop: '8px', fontSize: '0.76rem' }}>
            <div>
              <span style={{ color: '#94a3b8' }}>Global Mastery: </span>
              <strong className="font-mono" style={{ color: '#22d3ee' }}>
                {overallMastery}%
              </strong>
            </div>
            <div>
              <span style={{ color: '#94a3b8' }}>XP: </span>
              <strong className="font-mono" style={{ color: '#fbbf24' }}>
                {progress.xp}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Flame size={13} color="#fb923c" />
              <strong className="font-mono" style={{ color: '#fb923c' }}>
                {progress.streak}
              </strong>
            </div>
          </div>

          {/* Mastery Progress Bar */}
          <div
            style={{
              height: '5px',
              borderRadius: '99px',
              background: 'rgba(30,41,59,0.9)',
              marginTop: '7px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${overallMastery}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${realm.theme.primaryColor}, #22d3ee)`,
                transition: 'width 0.35s ease',
              }}
            />
          </div>
        </div>

        {/* Center: AURA Drone Spaced Repetition Pulse Button */}
        <div style={{ pointerEvents: 'auto', display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
          <button
            onClick={onOpenSpacedReview}
            className={`btn ${dueCount > 0 ? 'btn-amber pulse-amber' : 'btn-ghost'}`}
            style={{ padding: '7px 13px', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
            title="Run AURA Spaced-Repetition Recall Burst (Press R)"
          >
            <Radio size={15} />
            <span>
              AURA Recall {dueCount > 0 ? `(${dueCount} Due)` : 'Pulse'}
            </span>
            <span className="kbd" style={dueCount > 0 ? { background: '#0b0f19', color: '#fbbf24' } : undefined}>
              R
            </span>
          </button>
        </div>

        {/* Right: Action Buttons + Minimap Radar */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '14px', flexShrink: 0 }}>
          <div style={{ pointerEvents: 'auto', display: 'flex', gap: '6px', flexWrap: 'nowrap', justifyContent: 'flex-end' }}>
            <button onClick={onOpenAtlas} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
              <Map size={14} color="#38bdf8" /> Atlas <span className="kbd">M</span>
            </button>
            <button onClick={onOpenCodex} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
              <BookOpen size={14} color="#a855f7" /> Codex <span className="kbd">C</span>
            </button>
            <button onClick={onToggleCamera} className="btn btn-ghost" style={{ padding: '6px 9px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
              <Eye size={14} color="#2dd4bf" /> {firstPerson ? '1P' : '3P'} <span className="kbd">V</span>
            </button>
            <button onClick={onToggleMute} className="btn btn-ghost" style={{ padding: '6px 8px' }} title="Toggle Audio">
              {muted ? <VolumeX size={14} color="#94a3b8" /> : <Volume2 size={14} color="#34d399" />}
            </button>
            <button onClick={onOpenHelp} className="btn btn-ghost" style={{ padding: '6px 8px' }} title="Controls & Guide">
              <HelpCircle size={14} color="#e2e8f0" />
            </button>
          </div>

          {/* Minimap Radar */}
          <div
            className="glass-panel"
            style={{
              pointerEvents: 'auto',
              width: '148px',
              height: '148px',
              borderRadius: '50%',
              position: 'relative',
              overflow: 'hidden',
              borderColor: `${realm.theme.primaryColor}66`,
            }}
            title="Click any glowing node in 3D or use WASD to explore"
          >
            {/* Radar rings */}
            <div
              style={{
                position: 'absolute',
                inset: '22%',
                borderRadius: '50%',
                border: '1px solid rgba(148,163,184,0.16)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: '1px',
                background: 'rgba(148,163,184,0.12)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: 0,
                right: 0,
                height: '1px',
                background: 'rgba(148,163,184,0.12)',
              }}
            />
            <span
              className="font-mono"
              style={{
                position: 'absolute',
                top: '4px',
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: '0.62rem',
                color: '#38bdf8',
                fontWeight: 700,
              }}
            >
              N · GATE
            </span>

            {/* Beacons on radar */}
            {realm.beacons.map((b) => {
              const pos = toMap(b.position[0], b.position[2]);
              const done = syncedSet.has(b.id);
              return (
                <button
                  key={b.id}
                  onClick={() => onWalkToId(b.id)}
                  title={`Walk to: ${b.shortLabel}`}
                  style={{
                    position: 'absolute',
                    ...pos,
                    transform: 'translate(-50%, -50%)',
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    border: 'none',
                    cursor: 'pointer',
                    background: done ? '#10b981' : realm.theme.primaryColor,
                    boxShadow: `0 0 8px ${done ? '#10b981' : realm.theme.primaryColor}`,
                  }}
                />
              );
            })}

            {/* Shards on radar */}
            {realm.shards.map((s) => {
              if (collectedSet.has(s.id)) return null;
              const pos = toMap(s.position[0], s.position[2]);
              return (
                <div
                  key={s.id}
                  style={{
                    position: 'absolute',
                    ...pos,
                    transform: 'translate(-50%, -50%)',
                    width: '5px',
                    height: '5px',
                    borderRadius: '50%',
                    background: '#fde047',
                  }}
                />
              );
            })}

            {/* Lab on radar */}
            <button
              onClick={() => onWalkToId(`lab-${realm.id}`)}
              title={`Walk to Lab: ${realm.labTitle}`}
              style={{
                position: 'absolute',
                ...toMap(realm.labPosition[0], realm.labPosition[2]),
                transform: 'translate(-50%, -50%) rotate(45deg)',
                width: '10px',
                height: '10px',
                border: 'none',
                cursor: 'pointer',
                background: labDone ? '#10b981' : '#38bdf8',
                boxShadow: '0 0 8px #38bdf8',
              }}
            />

            {/* Portal on radar */}
            <button
              onClick={() => onWalkToId(`portal-${realm.id}`)}
              title="Walk to Mastery Gate"
              style={{
                position: 'absolute',
                ...toMap(realm.portalPosition[0], realm.portalPosition[2]),
                transform: 'translate(-50%, -50%)',
                width: '13px',
                height: '13px',
                borderRadius: '50%',
                border: `2px solid ${portalReady ? '#22d3ee' : '#f43f5e'}`,
                background: 'rgba(15,23,42,0.8)',
                cursor: 'pointer',
              }}
            />

            {/* Player Arrow */}
            <div
              style={{
                position: 'absolute',
                ...toMap(minimap.playerX, minimap.playerZ),
                transform: `translate(-50%, -50%) rotate(${-minimap.playerYaw}rad)`,
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderBottom: '11px solid #ffffff',
                filter: 'drop-shadow(0 0 4px #38bdf8)',
              }}
            />
          </div>
        </div>
      </div>

      {/* MIDDLE-LEFT: Realm Quest Tracker (Clickable Auto-Navigate!) */}
      <div
        className="glass-panel"
        style={{
          pointerEvents: 'auto',
          alignSelf: 'flex-start',
          borderRadius: '14px',
          padding: '11px 14px',
          width: '258px',
          fontSize: '0.78rem',
        }}
      >
        <div
          className="font-mono"
          style={{
            fontSize: '0.68rem',
            letterSpacing: '0.08em',
            color: realm.theme.accentColor,
            marginBottom: '7px',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>REALM OBJECTIVES</span>
          <span>{realmMastery}% MASTERY</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          {realm.beacons.map((b) => {
            const done = syncedSet.has(b.id);
            return (
              <button
                key={b.id}
                onClick={() => onWalkToId(b.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  background: 'transparent',
                  border: 'none',
                  color: done ? '#6ee7b7' : '#e2e8f0',
                  cursor: 'pointer',
                  textAlign: 'left',
                  padding: '2px 0',
                  fontSize: '0.77rem',
                }}
                title="Click to auto-walk to this Beacon"
              >
                {done ? <CheckCircle2 size={14} color="#10b981" /> : <Circle size={14} color={realm.theme.primaryColor} />}
                <span style={{ textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.8 : 1 }}>
                  {b.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => onWalkToId(`lab-${realm.id}`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'transparent',
              border: 'none',
              color: labDone ? '#6ee7b7' : '#7dd3fc',
              cursor: 'pointer',
              textAlign: 'left',
              padding: '3px 0',
              fontSize: '0.77rem',
              borderTop: '1px solid rgba(148,163,184,0.14)',
              marginTop: '3px',
              paddingTop: '6px',
            }}
          >
            <FlaskConical size={14} color={labDone ? '#10b981' : '#38bdf8'} />
            <span>{labDone ? '✓ Interactive Lab Done' : 'Complete Engineering Lab'}</span>
          </button>

          <button
            onClick={() => onWalkToId(`portal-${realm.id}`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'transparent',
              border: 'none',
              color: realmCompleted ? '#6ee7b7' : portalReady ? '#22d3ee' : '#fb7185',
              cursor: 'pointer',
              textAlign: 'left',
              padding: '2px 0',
              fontSize: '0.77rem',
              fontWeight: 600,
            }}
          >
            {portalReady ? <Compass size={14} /> : <Lock size={14} />}
            <span>
              {realmCompleted
                ? '✓ Mastery Gate Conquered'
                : portalReady
                ? 'Enter Mastery Gate Trial!'
                : 'Gate Locked (Sync All + Lab)'}
            </span>
          </button>
        </div>

        <div
          className="font-mono"
          style={{
            marginTop: '8px',
            paddingTop: '6px',
            borderTop: '1px solid rgba(148,163,184,0.14)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.7rem',
            color: '#fde047',
          }}
        >
          <span>
            <Sparkles size={11} style={{ display: 'inline', marginRight: '4px' }} />
            Echo Shards: {realmShardsDone}/{realm.shards.length}
          </span>
          <span style={{ color: '#94a3b8' }}>
            Total {progress.collectedShardIds.length}/{TOTAL_SHARDS}
          </span>
        </div>
      </div>

      {/* BOTTOM AREA: Echo Shard Flashcard Toast + Proximity Interact Prompt + Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        {/* Collectible Echo Shard Flashcard Toast */}
        {shardToast && (
          <div
            className="glass-modal animate-slide-up"
            style={{
              maxWidth: '560px',
              borderRadius: '14px',
              padding: '12px 18px',
              borderColor: 'rgba(250, 204, 21, 0.55)',
              textAlign: 'center',
            }}
          >
            <div
              className="font-mono"
              style={{ fontSize: '0.72rem', color: '#fde047', fontWeight: 700, marginBottom: '3px' }}
            >
              ✦ MEMORY SHARD COLLECTED · +25 XP · [{shardToast.mnemonicTag}]
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: '2px' }}>
              {shardToast.flashTitle}
            </div>
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.4 }}>
              {shardToast.flashFact}
            </div>
          </div>
        )}

        {/* Proximity Interaction Prompt */}
        {nearbyTarget && (
          <button
            onClick={() => onInteract(nearbyTarget)}
            className="glass-modal animate-slide-up"
            style={{
              pointerEvents: 'auto',
              cursor: 'pointer',
              borderRadius: '14px',
              padding: '11px 22px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              color: '#f8fafc',
              borderColor: nearbyTarget.locked ? 'rgba(244,63,94,0.65)' : 'rgba(34,211,238,0.75)',
            }}
          >
            <span className="kbd" style={{ fontSize: '0.88rem', padding: '4px 10px' }}>
              E
            </span>
            <div style={{ textAlign: 'left' }}>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {nearbyTarget.label}
              </div>
              <div style={{ fontSize: '0.76rem', color: nearbyTarget.locked ? '#fda4af' : '#7dd3fc' }}>
                {nearbyTarget.subtitle}
              </div>
            </div>
          </button>
        )}

        {/* Subtle Bottom Controls Bar */}
        <div
          className="glass-panel"
          style={{
            borderRadius: '99px',
            padding: '6px 16px',
            fontSize: '0.73rem',
            color: '#94a3b8',
            display: 'flex',
            gap: '14px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <span>
            <span className="kbd">WASD</span> / <span className="kbd">Arrows</span> Move
          </span>
          <span>
            <span className="kbd">Drag</span> Look · <span className="kbd">Click</span> Auto-Walk
          </span>
          <span>
            <span className="kbd">Shift</span> Boost · <span className="kbd">Space</span> Jump
          </span>
          <span>
            <span className="kbd">E</span> Interact · <span className="kbd">R</span> Spaced Review
          </span>
        </div>
      </div>
    </div>
  );
};
