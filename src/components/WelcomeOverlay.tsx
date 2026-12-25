import React from 'react';
import { Compass, FlaskConical, Play, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import type { PlayerProgress } from '../types/game';
import { ALL_BEACONS } from '../data/curriculum';
import { getOverallMastery } from '../engine/spacedRepetition';

interface WelcomeOverlayProps {
  progress: PlayerProgress;
  isHelpMode?: boolean;
  onStart: () => void;
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({
  progress,
  isHelpMode = false,
  onStart,
}) => {
  const returning = progress.xp > 0;
  const mastery = getOverallMastery(progress, ALL_BEACONS.length);

  return (
    <div className="modal-backdrop" style={{ zIndex: 50 }}>
      <div className="glass-modal modal-card animate-slide-up" style={{ maxWidth: '760px' }}>
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <div
            className="font-mono"
            style={{
              display: 'inline-block',
              fontSize: '0.74rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: '#22d3ee',
              padding: '4px 12px',
              borderRadius: '99px',
              background: 'rgba(34,211,238,0.14)',
              border: '1px solid rgba(34,211,238,0.4)',
              marginBottom: '10px',
            }}
          >
            3D FIRST-PRINCIPLES MASTERY WORLD · ALL 10 TM FORUM SPECS
          </div>
          <h1 className="font-display" style={{ fontSize: '2.15rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            AUTONOMOUS NEXUS
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.94rem', marginTop: '6px', lineHeight: 1.55 }}>
            Explore 8 interconnected 3D realms as a solo Network Architect—from L0 manual foundations to L5 self-governing Intent Ontologies—engineered with <strong style={{ color: '#fde047' }}>Repetition Everywhere</strong> so you master the entire Autonomous Networks specification suite over a couple of exciting days!
          </p>
        </div>

        {/* 4 Core Gameplay Pillars */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '16px' }}>
          {[
            {
              icon: <Compass size={17} color="#38bdf8" />,
              title: '1. Explore & Sync Beacons',
              desc: 'Walk or click glowing 3D Knowledge Beacons to learn every concept from first principles and pass an instant recall sync.',
            },
            {
              icon: <Sparkles size={17} color="#fde047" />,
              title: '2. Repetition Everywhere',
              desc: 'Collect 48 floating Echo Shards, read 32 3D Holographic Billboards, hit Spiral Recall Nodes, and trigger AURA Drone Reviews [R].',
            },
            {
              icon: <FlaskConical size={17} color="#34d399" />,
              title: '3. Hands-On 3D Labs',
              desc: 'Build TURTLE RDF intents, route I/F/K packets, heal alarm storms, and calculate IG1252 L_base + L_extra live!',
            },
            {
              icon: <ShieldCheck size={17} color="#c084fc" />,
              title: '4. Mastery Gate Trials',
              desc: 'Pass each Realm’s Gate Trial (≥80%, mixing new + prior-realm recall) to unlock the Portal onward to L5 Singularity!',
            },
          ].map((p) => (
            <div
              key={p.title}
              style={{
                background: 'rgba(15,23,42,0.75)',
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: '12px',
                padding: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '0.88rem', marginBottom: '4px' }}>
                {p.icon}
                <span>{p.title}</span>
              </div>
              <p style={{ fontSize: '0.79rem', color: '#cbd5e1', lineHeight: 1.45 }}>{p.desc}</p>
            </div>
          ))}
        </div>

        {/* Controls Quick Reference */}
        <div
          style={{
            background: 'rgba(14,165,233,0.09)',
            border: '1px solid rgba(56,189,248,0.28)',
            borderRadius: '11px',
            padding: '10px 14px',
            fontSize: '0.8rem',
            color: '#cbd5e1',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'center',
            marginBottom: '18px',
          }}
        >
          <span><span className="kbd">WASD</span> / <span className="kbd">Arrows</span> Walk</span>
          <span><span className="kbd">Mouse Drag</span> Look Around</span>
          <span><span className="kbd">Click Node</span> Auto-Walk & Interact</span>
          <span><span className="kbd">E</span> Interact</span>
          <span><span className="kbd">Shift</span> Sprint</span>
          <span><span className="kbd">Space</span> Jump</span>
          <span><span className="kbd">V</span> 3P / 1P View</span>
          <span><span className="kbd">M</span> Atlas</span>
          <span><span className="kbd">C</span> Codex</span>
          <span><span className="kbd">R</span> AURA Review</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', alignItems: 'center' }}>
          <button onClick={onStart} className="btn btn-primary" style={{ padding: '11px 28px', fontSize: '0.98rem' }}>
            <Play size={17} />
            {isHelpMode
              ? 'Resume Exploration'
              : returning
              ? `Continue Journey (Realm ${progress.currentRealmId} · ${mastery}% Mastery)`
              : 'Launch 3D Exploration (Realm 1)'}
          </button>
        </div>

        {returning && !isHelpMode && (
          <div className="font-mono" style={{ textAlign: 'center', marginTop: '10px', fontSize: '0.74rem', color: '#94a3b8' }}>
            <Radio size={12} style={{ display: 'inline', marginRight: '5px', color: '#fbbf24' }} />
            Saved progress loaded automatically · {progress.xp} XP · {progress.completedRealmIds.length}/8 Realms Conquered
          </div>
        )}
      </div>
    </div>
  );
};
