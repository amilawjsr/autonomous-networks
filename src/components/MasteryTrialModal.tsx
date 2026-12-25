import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Radio,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { QuizQuestion } from '../types/game';
import { soundEngine } from '../engine/audio';

export type TrialMode = 'gate' | 'spiral-echo' | 'aura-spaced';

interface MasteryTrialModalProps {
  mode: TrialMode;
  title: string;
  subtitle: string;
  questions: QuizQuestion[];
  passThreshold?: number; // e.g., 0.8 for Mastery Gate
  onRecordAnswer: (question: QuizQuestion, correct: boolean) => void;
  onFinish: (passed: boolean, score: number, total: number) => void;
  onClose: () => void;
}

export const MasteryTrialModal: React.FC<MasteryTrialModalProps> = ({
  mode,
  title,
  subtitle,
  questions,
  passThreshold = 0.8,
  onRecordAnswer,
  onFinish,
  onClose,
}) => {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const current = questions[index];
  const isCorrect = current && selected === current.correctIndex;
  const total = questions.length;

  const handleSubmit = () => {
    if (selected === null || !current) return;
    setSubmitted(true);
    const ok = selected === current.correctIndex;
    if (ok) {
      setCorrectCount((c) => c + 1);
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
    }
    onRecordAnswer(current, ok);
  };

  const handleNext = () => {
    if (index + 1 >= total) {
      const finalScore = correctCount;
      const passed = finalScore / Math.max(1, total) >= passThreshold;
      if (passed) soundEngine.playPortalUnlock();
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      setSubmitted(false);
    }
  };

  const handleRetry = () => {
    setIndex(0);
    setSelected(null);
    setSubmitted(false);
    setCorrectCount(0);
    setDone(false);
  };

  const badgeLabel =
    mode === 'gate'
      ? 'MASTERY GATE TRIAL (≥80% REQUIRED)'
      : mode === 'spiral-echo'
      ? 'SPIRAL RECALL ECHO (PRIOR REALMS)'
      : 'AURA SPACED-REPETITION PULSE';

  const ratio = total > 0 ? correctCount / total : 1;
  const passed = ratio >= passThreshold;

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
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '99px',
                  background:
                    mode === 'gate'
                      ? 'rgba(34,211,238,0.18)'
                      : mode === 'spiral-echo'
                      ? 'rgba(245,158,11,0.18)'
                      : 'rgba(168,85,247,0.2)',
                  color: mode === 'gate' ? '#22d3ee' : mode === 'spiral-echo' ? '#fbbf24' : '#c084fc',
                  border: '1px solid rgba(148,163,184,0.32)',
                }}
              >
                {badgeLabel}
              </span>
            </div>
            <h2 className="font-display" style={{ fontSize: '1.4rem', fontWeight: 700 }}>
              {title}
            </h2>
            <p style={{ fontSize: '0.84rem', color: '#94a3b8', marginTop: '2px' }}>{subtitle}</p>
          </div>

          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '7px' }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Progress Bar */}
        {!done && total > 0 && (
          <div style={{ marginTop: '14px', marginBottom: '16px' }}>
            <div
              className="font-mono"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.74rem',
                color: '#94a3b8',
                marginBottom: '6px',
              }}
            >
              <span>
                Question {index + 1} of {total}
              </span>
              <span style={{ color: '#34d399' }}>
                Correct: {correctCount}/{index + (submitted ? 1 : 0)}
              </span>
            </div>
            <div style={{ height: '6px', borderRadius: '99px', background: 'rgba(30,41,59,0.9)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${((index + (submitted ? 1 : 0)) / total) * 100}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0ea5e9, #a855f7)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>
        )}

        {/* Question Body OR Summary */}
        {!done && current ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                background: 'rgba(15,23,42,0.82)',
                border: '1px solid rgba(148,163,184,0.22)',
                borderRadius: '12px',
                padding: '15px 17px',
              }}
            >
              <div
                className="font-mono"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.72rem',
                  color: '#38bdf8',
                  marginBottom: '6px',
                }}
              >
                <span>
                  REALM {current.realmId} · {current.specRef}
                </span>
                <span style={{ textTransform: 'uppercase', color: '#fbbf24' }}>{current.difficulty}</span>
              </div>
              <p style={{ fontSize: '1rem', fontWeight: 600, lineHeight: 1.5 }}>{current.prompt}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {current.options.map((opt, idx) => {
                let border = 'rgba(148,163,184,0.25)';
                let bg = 'rgba(30,41,59,0.58)';
                if (submitted) {
                  if (idx === current.correctIndex) {
                    border = '#10b981';
                    bg = 'rgba(16,185,129,0.2)';
                  } else if (idx === selected) {
                    border = '#f43f5e';
                    bg = 'rgba(244,63,94,0.18)';
                  }
                } else if (selected === idx) {
                  border = '#38bdf8';
                  bg = 'rgba(14,165,233,0.22)';
                }

                return (
                  <button
                    key={idx}
                    disabled={submitted}
                    onClick={() => setSelected(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '12px 14px',
                      borderRadius: '11px',
                      border: `1.5px solid ${border}`,
                      background: bg,
                      color: '#f1f5f9',
                      fontSize: '0.89rem',
                      lineHeight: 1.45,
                      cursor: submitted ? 'default' : 'pointer',
                      display: 'flex',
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
                  padding: '12px 15px',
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
                    marginBottom: '4px',
                  }}
                >
                  {isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  <span>{isCorrect ? 'Mastery Reinforced! (+50 XP)' : 'Not quite — lock in this principle:'}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.5 }}>{current.explanation}</p>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              {!submitted ? (
                <button onClick={handleSubmit} disabled={selected === null} className="btn btn-primary">
                  Confirm Answer
                </button>
              ) : (
                <button onClick={handleNext} className="btn btn-emerald">
                  {index + 1 >= total ? 'View Trial Results' : 'Next Question →'}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Summary Screen */
          <div style={{ textAlign: 'center', padding: '18px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
            {passed ? (
              <div
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '50%',
                  background: 'rgba(16,185,129,0.2)',
                  border: '2px solid #10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {mode === 'gate' ? <ShieldCheck size={34} color="#34d399" /> : <Award size={34} color="#fbbf24" />}
              </div>
            ) : (
              <div
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '50%',
                  background: 'rgba(244,63,94,0.18)',
                  border: '2px solid #f43f5e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Radio size={32} color="#fb7185" />
              </div>
            )}

            <h3 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {passed
                ? mode === 'gate'
                  ? 'MASTERY GATE CONQUERED!'
                  : 'SPACED REPETITION COMPLETE!'
                : 'MASTERY THRESHOLD NOT MET YET'}
            </h3>

            <div className="font-mono" style={{ fontSize: '1.15rem', color: passed ? '#34d399' : '#fda4af' }}>
              Score: {correctCount} / {total} ({Math.round(ratio * 100)}%)
            </div>

            <p style={{ maxWidth: '520px', fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.55 }}>
              {passed
                ? mode === 'gate'
                  ? 'Your command of both this Realm and earlier spaced-repetition principles is verified. The Portal is open!'
                  : 'Every active retrieval strengthens your long-term memory curves across the 10 TM Forum specs!'
                : `You need at least ${Math.round(passThreshold * 100)}% to unlock the next Realm. Every missed concept has been queued in your SM-2 memory deck—review and strike again!`}
            </p>

            <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
              {!passed && (
                <button onClick={handleRetry} className="btn btn-amber">
                  <RotateCcw size={15} /> Retry Trial Now
                </button>
              )}
              <button
                onClick={() => onFinish(passed, correctCount, total)}
                className={`btn ${passed ? 'btn-emerald' : 'btn-ghost'}`}
              >
                {passed ? (
                  <>
                    <Flame size={15} /> {mode === 'gate' ? 'Enter Unlocked Portal →' : 'Return to 3D World'}
                  </>
                ) : (
                  'Return to Realm'
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
