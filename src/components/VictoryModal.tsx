import React from 'react';
import { Award, CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import { ALL_BEACONS, TOTAL_SHARDS } from '../data/curriculum';
import type { PlayerProgress } from '../types/game';
import { getOverallMastery } from '../engine/spacedRepetition';

interface VictoryModalProps {
  progress: PlayerProgress;
  onContinueExploring: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  progress,
  onContinueExploring,
}) => {
  const mastery = getOverallMastery(progress, ALL_BEACONS.length);
  const accuracy =
    progress.totalQuestionsAnswered > 0
      ? Math.round((progress.totalQuestionsCorrect / progress.totalQuestionsAnswered) * 100)
      : 100;

  const specs = [
    'IG1218 Business Framework',
    'IG1230 Tech Architecture',
    'IG1251 Ref Architecture',
    'IG1252 Level Evaluation',
    'IG1253 Intent Paradigm',
    'IG1253A Intent Modeling',
    'IG1253D Capability Profiles',
    'IG1260 Project Blueprint',
    'TR290B Intent Reporting',
    'TR292 Intent Ontology (TIO)',
  ];

  return (
    <div className="modal-backdrop">
      <div
        className="glass-modal modal-card animate-slide-up"
        style={{ textAlign: 'center', borderColor: 'rgba(250,204,21,0.65)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onContinueExploring} className="btn btn-ghost" style={{ padding: '6px' }}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            width: '84px',
            height: '84px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(234,179,8,0.28), rgba(6,182,212,0.28))',
            border: '2px solid #fde047',
            margin: '0 auto 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Trophy size={42} color="#fde047" />
        </div>

        <div className="font-mono" style={{ fontSize: '0.76rem', color: '#fde047', letterSpacing: '0.12em' }}>
          CAMPAIGN COMPLETE · LEVEL 5 SINGULARITY ACHIEVED
        </div>
        <h2 className="font-display" style={{ fontSize: '2rem', fontWeight: 700, marginTop: '6px' }}>
          Grand Autonomous Network Architect
        </h2>
        <p style={{ maxWidth: '600px', margin: '10px auto 18px', fontSize: '0.93rem', color: '#cbd5e1', lineHeight: 1.6 }}>
          You have explored all 8 3D Realms, completed every hands-on Engineering Lab, conquered every Mastery Gate, and synthesized all 10 official TM Forum Autonomous Networks specifications from first principles!
        </p>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '18px' }}>
          {[
            { label: 'Global Mastery', value: `${mastery}%`, color: '#22d3ee' },
            { label: 'Total XP', value: `${progress.xp}`, color: '#fde047' },
            { label: 'Recall Accuracy', value: `${accuracy}%`, color: '#34d399' },
            { label: 'Echo Shards', value: `${progress.collectedShardIds.length}/${TOTAL_SHARDS}`, color: '#c084fc' },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: 'rgba(15,23,42,0.8)',
                borderRadius: '11px',
                padding: '11px',
                border: '1px solid rgba(148,163,184,0.22)',
              }}
            >
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: s.color }}>
                {s.value}
              </div>
              <div className="font-mono" style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: '2px' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* 10 Spec Mastery Badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', justifyContent: 'center', marginBottom: '20px' }}>
          {specs.map((sp) => (
            <span
              key={sp}
              className="font-mono"
              style={{
                fontSize: '0.71rem',
                padding: '4px 10px',
                borderRadius: '99px',
                background: 'rgba(16,185,129,0.14)',
                border: '1px solid rgba(16,185,129,0.45)',
                color: '#a7f3d0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <CheckCircle2 size={12} color="#34d399" /> {sp}
            </span>
          ))}
        </div>

        <button onClick={onContinueExploring} className="btn btn-amber" style={{ padding: '10px 22px', fontSize: '0.95rem' }}>
          <Award size={17} /> Continue Free-Roam & Spaced-Repetition Mastery <Sparkles size={15} />
        </button>
      </div>
    </div>
  );
};
