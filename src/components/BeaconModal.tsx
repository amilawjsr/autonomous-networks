import React, { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Cpu,
  Lightbulb,
  Sparkles,
  X,
  XCircle,
  ArrowRight,
} from 'lucide-react';
import type { ConceptBeacon } from '../types/game';
import { soundEngine } from '../engine/audio';

interface BeaconModalProps {
  beacon: ConceptBeacon;
  masteryPercent: number;
  alreadySynced: boolean;
  onComplete: (beaconId: string, correct: boolean) => void;
  onClose: () => void;
}

export const BeaconModal: React.FC<BeaconModalProps> = ({
  beacon,
  masteryPercent,
  alreadySynced,
  onComplete,
  onClose,
}) => {
  const [step, setStep] = useState<'learn' | 'check'>('learn');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const q = beacon.quickCheck;
  const isCorrect = selectedIdx === q.correctIndex;

  const handleSubmit = () => {
    if (selectedIdx === null) return;
    setSubmitted(true);
    if (selectedIdx === q.correctIndex) {
      soundEngine.playBeaconSync();
    } else {
      soundEngine.playWrong();
    }
  };

  const handleFinish = () => {
    onComplete(beacon.id, isCorrect);
  };

  return (
    <div className="modal-backdrop">
      <div className="glass-modal modal-card animate-slide-up">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                className="font-mono"
                style={{
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '99px',
                  background: 'rgba(34,211,238,0.16)',
                  color: '#22d3ee',
                  border: '1px solid rgba(34,211,238,0.4)',
                }}
              >
                KNOWLEDGE BEACON · {beacon.specRef}
              </span>
              <span
                className="font-mono"
                style={{
                  fontSize: '0.73rem',
                  color: masteryPercent >= 75 ? '#34d399' : '#fbbf24',
                }}
              >
                Mastery: {masteryPercent}%
              </span>
              {alreadySynced && (
                <span className="font-mono" style={{ fontSize: '0.72rem', color: '#34d399' }}>
                  ✓ Synced
                </span>
              )}
            </div>
            <h2 className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>
              {beacon.title}
            </h2>
          </div>

          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '7px' }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Step Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '14px', marginBottom: '16px' }}>
          <button
            onClick={() => setStep('learn')}
            className={`btn ${step === 'learn' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '0.8rem', padding: '6px 13px' }}
          >
            <Brain size={14} /> 1. First Principles
          </button>
          <button
            onClick={() => setStep('check')}
            className={`btn ${step === 'check' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '0.8rem', padding: '6px 13px' }}
          >
            <Sparkles size={14} /> 2. Active Recall Sync
          </button>
        </div>

        {step === 'learn' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <p style={{ fontSize: '0.96rem', lineHeight: 1.6, color: '#e2e8f0' }}>{beacon.summary}</p>

            {/* First Principles List */}
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.75)',
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: '12px',
                padding: '14px 16px',
              }}
            >
              <div
                className="font-mono"
                style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 700, marginBottom: '8px' }}
              >
                FIRST-PRINCIPLES BREAKDOWN
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {beacon.firstPrinciples.map((point, idx) => (
                  <li
                    key={idx}
                    style={{
                      fontSize: '0.88rem',
                      lineHeight: 1.5,
                      color: '#cbd5e1',
                      paddingLeft: '14px',
                      position: 'relative',
                    }}
                  >
                    <span style={{ position: 'absolute', left: 0, color: '#22d3ee' }}>▸</span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            {/* Key Formula / Architecture Banner */}
            {beacon.keyFormulaOrModel && (
              <div
                className="font-mono"
                style={{
                  background: 'rgba(14, 165, 233, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.42)',
                  borderRadius: '12px',
                  padding: '12px 15px',
                  fontSize: '0.84rem',
                  color: '#7dd3fc',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontSize: '0.68rem', color: '#38bdf8', marginBottom: '4px', fontWeight: 700 }}>
                  CORE MODEL / EQUATION
                </div>
                {beacon.keyFormulaOrModel}
              </div>
            )}

            {/* Real Telecom Example + Memory Anchor side-by-side */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.09)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                }}
              >
                <div
                  className="font-mono"
                  style={{
                    fontSize: '0.71rem',
                    color: '#34d399',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '6px',
                  }}
                >
                  <Cpu size={13} /> REAL-WORLD TELECOM SCENARIO
                </div>
                <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: '#d1fae5' }}>
                  {beacon.telecomExample}
                </p>
              </div>

              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                }}
              >
                <div
                  className="font-mono"
                  style={{
                    fontSize: '0.71rem',
                    color: '#fbbf24',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '6px',
                  }}
                >
                  <Lightbulb size={13} /> MEMORY ANCHOR (MEMORIZE THIS!)
                </div>
                <p style={{ fontSize: '0.86rem', lineHeight: 1.5, color: '#fef3c7', fontWeight: 600 }}>
                  {beacon.mnemonic}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button onClick={() => setStep('check')} className="btn btn-primary">
                Proceed to Active Recall Sync <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(148,163,184,0.22)',
                borderRadius: '12px',
                padding: '15px 17px',
              }}
            >
              <div className="font-mono" style={{ fontSize: '0.72rem', color: '#38bdf8', marginBottom: '6px' }}>
                ACTIVE RECALL VERIFICATION · {q.specRef}
              </div>
              <p style={{ fontSize: '1.02rem', fontWeight: 600, lineHeight: 1.5 }}>{q.prompt}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {q.options.map((opt, idx) => {
                let border = 'rgba(148,163,184,0.25)';
                let bg = 'rgba(30,41,59,0.58)';
                if (submitted) {
                  if (idx === q.correctIndex) {
                    border = '#10b981';
                    bg = 'rgba(16,185,129,0.2)';
                  } else if (idx === selectedIdx) {
                    border = '#f43f5e';
                    bg = 'rgba(244,63,94,0.18)';
                  }
                } else if (selectedIdx === idx) {
                  border = '#38bdf8';
                  bg = 'rgba(14,165,233,0.2)';
                }

                return (
                  <button
                    key={idx}
                    disabled={submitted}
                    onClick={() => setSelectedIdx(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 15px',
                      borderRadius: '11px',
                      border: `1.5px solid ${border}`,
                      background: bg,
                      color: '#f1f5f9',
                      fontSize: '0.9rem',
                      lineHeight: 1.45,
                      cursor: submitted ? 'default' : 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                    }}
                  >
                    <span className="font-mono" style={{ color: '#38bdf8', fontWeight: 700 }}>
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {submitted && (
              <div
                style={{
                  borderRadius: '12px',
                  padding: '13px 15px',
                  background: isCorrect ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)',
                  border: `1px solid ${isCorrect ? 'rgba(16,185,129,0.48)' : 'rgba(244,63,94,0.48)'}`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontWeight: 700,
                    color: isCorrect ? '#34d399' : '#fda4af',
                    marginBottom: '5px',
                  }}
                >
                  {isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                  <span>
                    {isCorrect
                      ? 'BEACON SYNCHRONIZED! (+100 XP · Concept Mastery Boosted)'
                      : 'Review the First-Principles Explanation — you can retry or return!'}
                  </span>
                </div>
                <p style={{ fontSize: '0.86rem', color: '#e2e8f0', lineHeight: 1.5 }}>{q.explanation}</p>
                <p
                  className="font-mono"
                  style={{ fontSize: '0.78rem', color: '#fde047', marginTop: '7px' }}
                >
                  Anchor: {beacon.mnemonic}
                </p>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
              <button onClick={() => setStep('learn')} className="btn btn-ghost">
                ← Review Concept
              </button>
              {!submitted ? (
                <button
                  onClick={handleSubmit}
                  disabled={selectedIdx === null}
                  className="btn btn-primary"
                >
                  Verify & Sync Beacon
                </button>
              ) : isCorrect ? (
                <button onClick={handleFinish} className="btn btn-emerald">
                  Complete Beacon Sync ✓
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setSelectedIdx(null);
                    }}
                    className="btn btn-amber"
                  >
                    Retry Recall
                  </button>
                  <button onClick={handleFinish} className="btn btn-ghost">
                    Log Attempt & Close
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
