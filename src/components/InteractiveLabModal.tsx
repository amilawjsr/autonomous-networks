import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  FlaskConical,
  Sparkles,
  X,
  AlertTriangle,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import type { LabType, RealmData } from '../types/game';
import { soundEngine } from '../engine/audio';

interface InteractiveLabModalProps {
  realm: RealmData;
  alreadyCompleted: boolean;
  onComplete: (realmId: number) => void;
  onClose: () => void;
}

export const InteractiveLabModal: React.FC<InteractiveLabModalProps> = ({
  realm,
  alreadyCompleted,
  onComplete,
  onClose,
}) => {
  const [solved, setSolved] = useState(false);

  const handleSolved = () => {
    if (!solved) {
      setSolved(true);
      soundEngine.playPortalUnlock();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="glass-modal modal-card modal-card-wide animate-slide-up">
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
                  background: 'rgba(56,189,248,0.18)',
                  color: '#38bdf8',
                  border: '1px solid rgba(56,189,248,0.45)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <FlaskConical size={12} /> REALM {realm.id} HANDS-ON ENGINEERING LAB
              </span>
              {(alreadyCompleted || solved) && (
                <span className="font-mono" style={{ fontSize: '0.74rem', color: '#34d399', fontWeight: 700 }}>
                  ✓ VERIFIED
                </span>
              )}
            </div>
            <h2 className="font-display" style={{ fontSize: '1.42rem', fontWeight: 700 }}>
              {realm.labTitle}
            </h2>
            <p style={{ fontSize: '0.84rem', color: '#94a3b8', marginTop: '2px' }}>{realm.labSubtitle}</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '7px' }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ marginTop: '16px' }}>
          <LabRouter labType={realm.labType} onSolved={handleSolved} />
        </div>

        {solved && (
          <div
            className="animate-slide-up"
            style={{
              marginTop: '16px',
              padding: '13px 16px',
              borderRadius: '12px',
              background: 'rgba(16,185,129,0.15)',
              border: '1px solid rgba(16,185,129,0.55)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <CheckCircle2 size={22} color="#34d399" />
              <div>
                <div style={{ fontWeight: 700, color: '#6ee7b7' }}>
                  Engineering Lab Mastered! (+180 XP)
                </div>
                <div style={{ fontSize: '0.82rem', color: '#d1fae5' }}>
                  All Realm concepts reinforced. Sync any remaining Beacons, then challenge the Mastery Gate!
                </div>
              </div>
            </div>
            <button onClick={() => onComplete(realm.id)} className="btn btn-emerald">
              Claim Mastery & Return to 3D World <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const LabRouter: React.FC<{ labType: LabType; onSolved: () => void }> = ({ labType, onSolved }) => {
  switch (labType) {
    case 'autonomy-slider':
      return <Lab1AutonomySlider onSolved={onSolved} />;
    case 'reference-points':
      return <Lab2ReferencePoints onSolved={onSolved} />;
    case 'closed-loop-healer':
      return <Lab3ClosedLoopHealer onSolved={onSolved} />;
    case 'level-scoring':
      return <Lab4LevelScoring onSolved={onSolved} />;
    case 'intent-lifecycle':
      return <Lab5IntentLifecycle onSolved={onSolved} />;
    case 'turtle-builder':
      return <Lab6TurtleBuilder onSolved={onSolved} />;
    case 'registry-reporting':
      return <Lab7RegistryReporting onSolved={onSolved} />;
    case 'singularity-crisis':
      return <Lab8SingularityCrisis onSolved={onSolved} />;
  }
};

// =========================================================================
// LAB 1: AUTONOMY SLIDER & 4 A'S CALIBRATOR
// =========================================================================
const Lab1AutonomySlider: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const [sliderLvl, setSliderLvl] = useState(2);
  const scenarios = [
    {
      id: 'a',
      text: 'A nightly cron script restarts an idle router using fixed rules (no learning).',
      answer: 'Automatic',
    },
    {
      id: 'b',
      text: 'Optical hardware flips to a backup fiber in <50ms reflexively with zero cognition.',
      answer: 'Autonomic',
    },
    {
      id: 'c',
      text: 'AI core predicts congestion, learns from prior outcomes, and re-optimizes 5G slices.',
      answer: 'Autonomous',
    },
    {
      id: 'd',
      text: 'Who holds legal ACCOUNTABILITY when an Autonomous Network executes a reroute?',
      answer: 'Human Legal Entity',
    },
  ];
  const choices = ['Automatic', 'Autonomic', 'Autonomous', 'Human Legal Entity'];
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const sliderLabels = [
    'L0 Manual: People do 100% of execution & decisions',
    'L1 Assisted: Online recording + assisted execution',
    'L2 Partial: Static rule-driven execution in selected scenarios',
    'L3 Conditional: Reactive closed-loop automation',
    'L4 High Autonomy: Predictive, intent-driven multi-domain autonomy',
    'L5 Full Autonomy: Zero-touch self-governing across all scenarios',
  ];

  const verify = () => {
    const allRight = scenarios.every((s) => picks[s.id] === s.answer);
    if (allRight && sliderLvl >= 4) {
      setFeedback('Perfect! You calibrated the Slider of Autonomy to L4+ and mastered the 4 A’s & Human Accountability.');
      onSolved();
    } else if (!allRight) {
      soundEngine.playWrong();
      setFeedback('Check your classifications! Remember: Automatic = fixed script, Autonomic = reflex, Autonomous = learning-by-doing, Accountability = ALWAYS Human.');
    } else {
      soundEngine.playWrong();
      setFeedback('Slide the Slider of Autonomy up to L4 or L5 to enable Intent-Driven High Autonomy!');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ background: 'rgba(15,23,42,0.8)', borderRadius: '12px', padding: '14px', border: '1px solid rgba(245,158,11,0.35)' }}>
        <div className="font-mono" style={{ fontSize: '0.75rem', color: '#fbbf24', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sliders size={14} /> STEP 1: SLIDE THE AUTONOMY CONTINUUM TO TARGET HIGH AUTONOMY (L4+)
        </div>
        <input
          type="range"
          min={0}
          max={5}
          value={sliderLvl}
          onChange={(e) => setSliderLvl(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#f59e0b', cursor: 'pointer' }}
        />
        <div className="font-mono" style={{ fontSize: '0.84rem', color: '#fef3c7', marginTop: '6px' }}>
          {sliderLabels[sliderLvl]}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        <div className="font-mono" style={{ fontSize: '0.75rem', color: '#38bdf8' }}>
          STEP 2: CLASSIFY EACH TELECOM MECHANISM (IG1230 §2.1–2.2)
        </div>
        {scenarios.map((s) => (
          <div
            key={s.id}
            style={{
              background: 'rgba(30,41,59,0.58)',
              border: '1px solid rgba(148,163,184,0.24)',
              borderRadius: '10px',
              padding: '10px 13px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '0.86rem', flex: '1 1 320px' }}>{s.text}</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {choices.map((c) => (
                <button
                  key={c}
                  onClick={() => setPicks((p) => ({ ...p, [s.id]: c }))}
                  className={`btn ${picks[s.id] === c ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ padding: '5px 9px', fontSize: '0.74rem' }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <div className="font-mono" style={{ fontSize: '0.8rem', color: '#fde047' }}>
          {feedback}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={verify} className="btn btn-primary">
          Verify Calibration
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 2: REFERENCE POINT PACKET ROUTER (I1-I3, F1-F3, K1-K3)
// =========================================================================
const Lab2ReferencePoints: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const routes = [
    { id: 'r1', flow: 'Smart Hospital sends Zero-X 5G Slice Intent to Business Operations', answer: 'I1' },
    { id: 'r2', flow: 'Business Operations translates offer into Service Intent for Service Operations', answer: 'I2' },
    { id: 'r3', flow: 'Two peer Service Autonomous Domains federate horizontally across regions', answer: 'F2' },
    { id: 'r4', flow: 'Service Operations pushes RAN & Transport Intents down to Resource Operations', answer: 'I3' },
    { id: 'r5', flow: 'Resource Layer streams telemetry samples to offline K&I and receives AI inference models', answer: 'K3' },
  ];
  const allPts = ['I1', 'I2', 'I3', 'F1', 'F2', 'F3', 'K1', 'K2', 'K3'];
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);

  const check = () => {
    const ok = routes.every((r) => picks[r.id] === r.answer);
    if (ok) {
      setErr(null);
      onSolved();
    } else {
      soundEngine.playWrong();
      setErr('Check the 3×3 matrix! I1(C↔B), I2(B↔S), I3(S↔R) | F1/F2/F3 = Horizontal Peer Federation | K1/K2/K3 = Offline AI K&I.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        className="font-mono"
        style={{
          background: 'rgba(6,182,212,0.1)',
          border: '1px solid rgba(34,211,238,0.35)',
          borderRadius: '10px',
          padding: '10px 14px',
          fontSize: '0.78rem',
          color: '#67e8f9',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '8px',
          textAlign: 'center',
        }}
      >
        <div>VERTICAL INTENT: I1 · I2 · I3</div>
        <div>PEER FEDERATION: F1 · F2 · F3</div>
        <div>AI KNOWLEDGE (K&I): K1 · K2 · K3</div>
      </div>

      {routes.map((r, i) => (
        <div
          key={r.id}
          style={{
            background: 'rgba(30,41,59,0.58)',
            border: '1px solid rgba(148,163,184,0.22)',
            borderRadius: '10px',
            padding: '10px 13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.85rem', flex: '1 1 320px' }}>
            <strong className="font-mono" style={{ color: '#22d3ee' }}>
              #{i + 1}
            </strong>{' '}
            {r.flow}
          </span>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {allPts.map((pt) => (
              <button
                key={pt}
                onClick={() => setPicks((p) => ({ ...p, [r.id]: pt }))}
                className={`btn font-mono ${picks[r.id] === pt ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '4px 8px', fontSize: '0.74rem' }}
              >
                {pt}
              </button>
            ))}
          </div>
        </div>
      ))}

      {err && (
        <div style={{ color: '#fda4af', fontSize: '0.82rem' }}>{err}</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={check} className="btn btn-primary">
          Energize Reference Points
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 3: CLOSED-LOOP ALARM STORM HEALER
// =========================================================================
const Lab3ClosedLoopHealer: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const stepsPool = [
    { id: 'exec', label: 'Execution: Reroute SRv6 backup path & verify SLA restoration' },
    { id: 'aware', label: 'Awareness: Compress 400 raw alarms & detect Metro-East latency spike' },
    { id: 'decide', label: 'Decision: Evaluate candidate backup paths against SLA Intent & select optimal route' },
    { id: 'analyze', label: 'Analysis: Correlate service+network faults via Knowledge Graph to locate failing optics' },
  ];
  const correctOrder = ['aware', 'analyze', 'decide', 'exec'];

  const [sequence, setSequence] = useState<string[]>([]);
  const [cognitiveOn, setCognitiveOn] = useState(false);
  const [interventionOn, setInterventionOn] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const toggleStep = (id: string) => {
    setSequence((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const executeLoop = () => {
    const orderOk = sequence.length === 4 && sequence.every((id, idx) => id === correctOrder[idx]);
    if (!orderOk) {
      soundEngine.playWrong();
      setMsg('Loop order mismatch! Click the 4 stages in exact order: Awareness → Analysis → Decision → Execution.');
      return;
    }
    if (!cognitiveOn || !interventionOn) {
      soundEngine.playWrong();
      setMsg('Enable BOTH Cognitive AI Learning AND Human Intervention Safety Hook (IG1230 §7.1.5–7.1.6)!');
      return;
    }
    setMsg('Alarm storm healed in 140ms! Closed Loop verified as a Cognitive Managed Entity.');
    onSolved();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
      <div
        style={{
          background: 'rgba(244,63,94,0.12)',
          border: '1px solid rgba(244,63,94,0.42)',
          borderRadius: '10px',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.85rem',
          color: '#fecdd3',
        }}
      >
        <AlertTriangle size={18} color="#fb7185" />
        <span>
          <strong>LIVE INCIDENT:</strong> 400 alarms flooding Metro-East IP Core! Click the 4 Closed-Loop stages in exact execution order, then engage Cognitive AI & Intervention safety.
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '8px' }}>
        {stepsPool.map((s) => {
          const idx = sequence.indexOf(s.id);
          return (
            <button
              key={s.id}
              onClick={() => toggleStep(s.id)}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: '11px',
                border: `1.5px solid ${idx >= 0 ? '#10b981' : 'rgba(148,163,184,0.25)'}`,
                background: idx >= 0 ? 'rgba(16,185,129,0.16)' : 'rgba(30,41,59,0.58)',
                color: '#f1f5f9',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span
                className="font-mono"
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: idx >= 0 ? '#10b981' : 'rgba(51,65,85,0.8)',
                  color: idx >= 0 ? '#052e16' : '#94a3b8',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {idx >= 0 ? idx + 1 : '·'}
              </span>
              <span style={{ fontSize: '0.84rem', lineHeight: 1.4 }}>{s.label}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setCognitiveOn((v) => !v)}
          className={`btn ${cognitiveOn ? 'btn-emerald' : 'btn-ghost'}`}
        >
          <Cpu size={15} /> {cognitiveOn ? '✓ Cognitive AI Self-Learning ON' : 'Enable Cognitive AI Learning'}
        </button>
        <button
          onClick={() => setInterventionOn((v) => !v)}
          className={`btn ${interventionOn ? 'btn-emerald' : 'btn-ghost'}`}
        >
          <Sparkles size={15} /> {interventionOn ? '✓ Human Intervention Hook ON' : 'Attach Human Intervention Hook'}
        </button>
      </div>

      {msg && <div className="font-mono" style={{ fontSize: '0.82rem', color: '#fde047' }}>{msg}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={() => setSequence([])} className="btn btn-ghost">
          Reset Order
        </button>
        <button onClick={executeLoop} className="btn btn-primary">
          Close & Execute Loop
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 4: IG1252 AN LEVEL SCORING FORGE (Table 5-19 REAL MATH!)
// =========================================================================
const Lab4LevelScoring: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  // Exact tasks & weights from IG1252 Table 5-18 & 5-19 (NE Unreachable)!
  const initialTasks = [
    { code: 'A1', name: 'Intent interpretation', weight: 10, level: 3 },
    { code: 'B1', name: 'Visualized monitoring', weight: 20, level: 4 },
    { code: 'B2', name: 'Fault identification', weight: 15, level: 4 },
    { code: 'C1', name: 'Demarcation & locating', weight: 10, level: 4 },
    { code: 'C2', name: 'Solution generation', weight: 10, level: 3 },
    { code: 'D1', name: 'Evaluation & decision-making (BOTTLENECK!)', weight: 15, level: 2 },
    { code: 'E1', name: 'Solution implementation', weight: 10, level: 4 },
    { code: 'E2', name: 'Service verification', weight: 10, level: 4 },
  ];

  const [tasks, setTasks] = useState(initialTasks);
  const [answerLbase, setAnswerLbase] = useState<string>('');
  const [msg, setMsg] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const method1 = tasks.reduce((acc, t) => acc + (t.weight / 100) * t.level, 0);
    const lBase = Math.min(...tasks.map((t) => t.level));
    const lExtra = tasks.reduce((acc, t) => acc + (t.level >= lBase + 1 ? t.weight / 100 : 0), 0);
    const method2 = lBase + lExtra;
    return {
      method1: Number(method1.toFixed(2)),
      lBase,
      lExtra: Number(lExtra.toFixed(2)),
      method2: Number(method2.toFixed(2)),
    };
  }, [tasks]);

  const setTaskLevel = (code: string, level: number) => {
    setTasks((prev) => prev.map((t) => (t.code === code ? { ...t, level } : t)));
  };

  const verify = () => {
    if (answerLbase !== '2') {
      soundEngine.playWrong();
      setMsg('First answer the quiz check: in the initial IG1252 Table 5-19 baseline (when D1 = L2), what was L_base?');
      return;
    }
    if (metrics.lBase < 3 || metrics.method2 < 3.6) {
      soundEngine.playWrong();
      setMsg('Now upgrade the bottleneck task D1 (and optionally A1/C2) so that Method 2 L_base reaches ≥ 3 and L_scenario ≥ 3.60!');
      return;
    }
    setMsg('Outstanding! You saw how upgrading bottleneck D1 jumps L_base from 2 → 3 and lifts L_scenario immediately!');
    onSolved();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Live Method 1 vs Method 2 Readout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
        <div style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(129,140,248,0.4)', borderRadius: '11px', padding: '11px 14px' }}>
          <div className="font-mono" style={{ fontSize: '0.7rem', color: '#a5b4fc' }}>SCORING METHOD 1 (Weighted Mean)</div>
          <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e0e7ff' }}>L {metrics.method1.toFixed(2)}</div>
        </div>
        <div style={{ background: 'rgba(168,85,247,0.16)', border: '1px solid rgba(192,132,252,0.5)', borderRadius: '11px', padding: '11px 14px' }}>
          <div className="font-mono" style={{ fontSize: '0.7rem', color: '#d8b4fe' }}>SCORING METHOD 2 (L_base + L_extra)</div>
          <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f3e8ff' }}>
            {metrics.lBase} + {metrics.lExtra.toFixed(2)} = <span style={{ color: '#34d399' }}>L {metrics.method2.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Baseline Check */}
      <div style={{ background: 'rgba(15,23,42,0.75)', borderRadius: '10px', padding: '10px 13px', border: '1px solid rgba(148,163,184,0.22)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <span style={{ fontSize: '0.84rem' }}>
          <strong>Check 1:</strong> In IG1252 Table 5-19’s initial baseline (where D1 = L2 and all others ≥ L3), what is <code>L_base</code>?
        </span>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['1', '2', '3', '4'].map((v) => (
            <button
              key={v}
              onClick={() => setAnswerLbase(v)}
              className={`btn font-mono ${answerLbase === v ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '4px 12px' }}
            >
              L_base = {v}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Task Matrix */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '7px' }}>
        {tasks.map((t) => {
          const isBottleneck = t.level === metrics.lBase;
          return (
            <div
              key={t.code}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 11px',
                borderRadius: '9px',
                background: isBottleneck ? 'rgba(244,63,94,0.14)' : 'rgba(30,41,59,0.52)',
                border: `1px solid ${isBottleneck ? 'rgba(244,63,94,0.5)' : 'rgba(148,163,184,0.18)'}`,
                fontSize: '0.8rem',
              }}
            >
              <div>
                <strong className="font-mono" style={{ color: isBottleneck ? '#fda4af' : '#38bdf8' }}>{t.code}</strong>{' '}
                <span>{t.name}</span>{' '}
                <span className="font-mono" style={{ color: '#94a3b8' }}>({t.weight}%)</span>
              </div>
              <div style={{ display: 'flex', gap: '3px' }}>
                {[1, 2, 3, 4].map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setTaskLevel(t.code, lv)}
                    className={`btn font-mono ${t.level === lv ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '3px 7px', fontSize: '0.72rem' }}
                  >
                    L{lv}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <p style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
        <strong>Check 2:</strong> Upgrade the red bottleneck task(s) above until Method 2 achieves <strong>L_base ≥ 3</strong> and <strong>L_scenario ≥ 3.60</strong>!
      </p>

      {msg && <div className="font-mono" style={{ fontSize: '0.8rem', color: '#fde047' }}>{msg}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={verify} className="btn btn-primary">
          Validate IG1252 Evaluation
        </button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 5: INTENT LIFECYCLE & CONFLICT RESOLVER (IG1253)
// =========================================================================
const Lab5IntentLifecycle: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const phases = [
    { id: 'dist', name: 'Distribution (Send Intent to Handler; Accept/Reject)' },
    { id: 'detect', name: 'Detection (Spot goal gap / incoming Intent Report)' },
    { id: 'oper', name: 'Operation (Handler fulfills domain & pushes Reports)' },
    { id: 'def', name: 'Definition (Formulate concrete Intent object)' },
    { id: 'inv', name: 'Investigation (Discover Handlers & Feasibility check)' },
  ];
  const expected = ['detect', 'inv', 'def', 'dist', 'oper'];
  const [seq, setSeq] = useState<string[]>([]);
  const [resolution, setResolution] = useState<string>('');
  const [msg, setMsg] = useState<string | null>(null);

  const toggle = (id: string) => {
    setSeq((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const verify = () => {
    const seqOk = seq.length === 5 && seq.every((id, i) => id === expected[i]);
    if (!seqOk) {
      soundEngine.playWrong();
      setMsg('Remember D-I-D-D-O! Detection → Investigation → Definition → Distribution → Operation.');
      return;
    }
    if (resolution !== 'regulatory') {
      soundEngine.playWrong();
      setMsg('Resolve the Explicit Contradiction: Regulatory compliance is mandatory and a Handler can NEVER silently rewrite an Owner’s intent!');
      return;
    }
    setMsg('DIDDO Lifecycle sequenced & Explicit Contradiction safely resolved!');
    onSolved();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="font-mono" style={{ fontSize: '0.75rem', color: '#e879f9' }}>
        PART 1: CLICK THE 5 INTENT LIFECYCLE PHASES IN EXACT ORDER (IG1253 §8)
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {phases.map((p) => {
          const i = seq.indexOf(p.id);
          return (
            <button
              key={p.id}
              onClick={() => toggle(p.id)}
              style={{
                textAlign: 'left',
                padding: '9px 13px',
                borderRadius: '10px',
                border: `1.5px solid ${i >= 0 ? '#d946ef' : 'rgba(148,163,184,0.22)'}`,
                background: i >= 0 ? 'rgba(217,70,239,0.16)' : 'rgba(30,41,59,0.55)',
                color: '#f1f5f9',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.85rem',
              }}
            >
              <span className="font-mono" style={{ fontWeight: 700, color: '#f0abfc', width: '24px' }}>
                {i >= 0 ? `#${i + 1}` : '○'}
              </span>
              <span>{p.name}</span>
            </button>
          );
        })}
      </div>

      <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.35)', borderRadius: '10px', padding: '11px 14px' }}>
        <div className="font-mono" style={{ fontSize: '0.74rem', color: '#fbbf24', marginBottom: '6px' }}>
          PART 2: RESOLVE EXPLICIT CONTRADICTION (IG1253 §18.2)
        </div>
        <p style={{ fontSize: '0.84rem', marginBottom: '8px', color: '#fef3c7' }}>
          Intent A (Regulator): <em>"All telecom transport links MUST use encryption."</em><br />
          Intent B (Cost Optimizer): <em>"Disable encryption on Link 4 to save 3% CPU."</em>
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {[
            { id: 'silent', label: 'Handler silently modifies Intent A to allow unencrypted Link 4.' },
            { id: 'regulatory', label: 'Honor higher-priority Regulatory Intent A; reject/report non-compliance on Intent B back to its Owner.' },
            { id: 'delete', label: 'Handler deletes both intents without sending any Intent Report.' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setResolution(opt.id)}
              className={`btn ${resolution === opt.id ? 'btn-primary' : 'btn-ghost'}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left', fontSize: '0.82rem' }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="font-mono" style={{ fontSize: '0.8rem', color: '#fde047' }}>{msg}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={() => setSeq([])} className="btn btn-ghost">Reset Order</button>
        <button onClick={verify} className="btn btn-primary">Verify Lifecycle & Conflict Resolution</button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 6: TURTLE RDF INTENT GRAPH BUILDER (IG1253A & TR292)
// =========================================================================
const Lab6TurtleBuilder: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const [rootClass, setRootClass] = useState('icm:SliceIntent');
  const [sep, setSep] = useState(',');
  const [expClass, setExpClass] = useState('icm:DeliveryExpectation');
  const [ctxBinding, setCtxBinding] = useState('binding');
  const [msg, setMsg] = useState<string | null>(null);

  const preview = `@prefix icm:  <http://tio.models.tmforum.org/tio/v3.6.0/IntentCommonModel/> .
@prefix quan: <http://tio.models.tmforum.org/tio/v3.6.0/QuantityOntology/> .
@prefix ex:   <https://operator.example/intents/> .

ex:SmartHospitalIntent
  a ${rootClass} ${sep}
  icm:hasExpectation ex:ExpDelivery , ex:ExpLatency ;
  icm:hasContext ex:HolidayPeakContext .

ex:ExpDelivery a ${expClass} ;
  icm:target ex:RemoteSurgerySlice .`;

  const validate = () => {
    const errors: string[] = [];
    if (rootClass !== 'icm:Intent') errors.push('icm:Intent has NO subclasses! Root class must be `icm:Intent`.');
    if (sep !== ';') errors.push('Use semicolon `;` for a Predicate List sharing the same Subject (`ex:SmartHospitalIntent`).');
    if (expClass !== 'icm:DeliveryExpectation') errors.push('Functional service/slice delivery uses `icm:DeliveryExpectation`.');
    if (ctxBinding !== 'non-binding') errors.push('Remember IG1253A §2.4: Context is NON-BINDING and never causes intent violation!');

    if (errors.length === 0) {
      setMsg('Valid TIO v3.6.0 TURTLE RDF Knowledge Graph compiled cleanly!');
      onSolved();
    } else {
      soundEngine.playWrong();
      setMsg(errors[0]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <pre
        className="font-mono"
        style={{
          background: '#050914',
          border: '1px solid rgba(45,212,191,0.4)',
          borderRadius: '11px',
          padding: '13px 15px',
          fontSize: '0.8rem',
          color: '#5eead4',
          overflowX: 'auto',
          lineHeight: 1.55,
        }}
      >
        {preview}
      </pre>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
        <div style={{ background: 'rgba(30,41,59,0.55)', padding: '10px', borderRadius: '10px' }}>
          <div className="font-mono" style={{ fontSize: '0.73rem', color: '#2dd4bf', marginBottom: '6px' }}>1. ROOT INTENT CLASS</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['icm:Intent', 'icm:SliceIntent', 'uml:Class'].map((opt) => (
              <button key={opt} onClick={() => setRootClass(opt)} className={`btn font-mono ${rootClass === opt ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '4px 9px', fontSize: '0.75rem' }}>
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: 'rgba(30,41,59,0.55)', padding: '10px', borderRadius: '10px' }}>
          <div className="font-mono" style={{ fontSize: '0.73rem', color: '#2dd4bf', marginBottom: '6px' }}>2. TURTLE PREDICATE SEPARATOR</div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[';', ',', '.'].map((opt) => (
              <button key={opt} onClick={() => setSep(opt)} className={`btn font-mono ${sep === opt ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '4px 12px', fontSize: '0.82rem' }}>
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: 'rgba(30,41,59,0.55)', padding: '10px', borderRadius: '10px' }}>
          <div className="font-mono" style={{ fontSize: '0.73rem', color: '#2dd4bf', marginBottom: '6px' }}>3. FUNCTIONAL EXPECTATION CLASS</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {['icm:DeliveryExpectation', 'icm:Reason', 'icm:IntentReport'].map((opt) => (
              <button key={opt} onClick={() => setExpClass(opt)} className={`btn font-mono ${expClass === opt ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: 'rgba(30,41,59,0.55)', padding: '10px', borderRadius: '10px' }}>
          <div className="font-mono" style={{ fontSize: '0.73rem', color: '#2dd4bf', marginBottom: '6px' }}>4. `ex:HolidayPeakContext` SEMANTICS</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button onClick={() => setCtxBinding('binding')} className={`btn ${ctxBinding === 'binding' ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
              Binding (triggers violation)
            </button>
            <button onClick={() => setCtxBinding('non-binding')} className={`btn ${ctxBinding === 'non-binding' ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '4px 9px', fontSize: '0.74rem' }}>
              Non-binding guidance
            </button>
          </div>
        </div>
      </div>

      {msg && <div className="font-mono" style={{ fontSize: '0.8rem', color: '#fde047' }}>{msg}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={validate} className="btn btn-primary">Compile & Validate RDF Graph</button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 7: REGISTRY DISCOVERY & REPORT MIRROR INSPECTOR (IG1253D & TR290B)
// =========================================================================
const Lab7RegistryReporting: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const candidates = [
    { id: 'h1', name: 'IMF-Billing-01', scope: 'Business Billing', role: 'Handler', format: 'TURTLE', models: 'icm v3.6.0' },
    { id: 'h2', name: 'IMF-RAN-Legacy', scope: '5G RAN Resource Ops', role: 'Handler', format: 'XML-only', models: 'proprietary v1' },
    { id: 'h3', name: 'IMF-RAN-TIO-West', scope: '5G RAN Resource Ops', role: 'Handler', format: 'TURTLE + JSON-LD', models: 'icm v3.6.0 + 3gpp-ran v1.2' },
  ];
  const [selectedHandler, setSelectedHandler] = useState('');
  const [reportAnswer, setReportAnswer] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const verify = () => {
    if (selectedHandler !== 'h3') {
      soundEngine.playWrong();
      setMsg('Pick the Handler whose Capability Profile matches Scope=5G RAN Resource Ops, Format=TURTLE, AND Models=icm v3.6.0 + 3gpp-ran!');
      return;
    }
    if (reportAnswer !== 'non-compliant-congestion') {
      soundEngine.playWrong();
      setMsg('Read the TR290B Intent Report carefully: `icm:result false` means Non-Compliant, explained by `icm:reason` + `met:` observation!');
      return;
    }
    setMsg('Registry Discovery + TR290B Mirror Report inspection verified!');
    onSolved();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="font-mono" style={{ fontSize: '0.75rem', color: '#38bdf8' }}>
        PART 1: QUERY INTENT MANAGER REGISTRY (Need: Scope = 5G RAN, Format = TURTLE, Models = icm v3.6.0 + 3gpp-ran)
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
        {candidates.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedHandler(c.id)}
            style={{
              textAlign: 'left',
              padding: '11px',
              borderRadius: '10px',
              border: `1.5px solid ${selectedHandler === c.id ? '#38bdf8' : 'rgba(148,163,184,0.22)'}`,
              background: selectedHandler === c.id ? 'rgba(14,165,233,0.18)' : 'rgba(30,41,59,0.55)',
              color: '#f1f5f9',
              cursor: 'pointer',
              fontSize: '0.79rem',
              lineHeight: 1.5,
            }}
          >
            <div className="font-mono" style={{ fontWeight: 700, color: '#7dd3fc' }}>{c.name}</div>
            <div>Scope: {c.scope}</div>
            <div>Format: {c.format}</div>
            <div>Models: {c.models}</div>
          </button>
        ))}
      </div>

      <div className="font-mono" style={{ fontSize: '0.75rem', color: '#fb7185', marginTop: '4px' }}>
        PART 2: INSPECT INCOMING TR290B MIRRORED INTENT REPORT
      </div>
      <pre
        className="font-mono"
        style={{
          background: '#050914',
          border: '1px solid rgba(244,63,94,0.4)',
          borderRadius: '10px',
          padding: '10px 13px',
          fontSize: '0.77rem',
          color: '#fecdd3',
          overflowX: 'auto',
        }}
      >{`ex:IR42 a icm:IntentReport ;
  icm:about ex:RANSliceIntent ;
  icm:reportSequenceNumber 42 ;
  icm:result false ;
  icm:reason [ rdf:label "PRB Congestion > 95% on Cell-19" ] ;
  met:observation [ met:metric ex:LatencyMs ; quan:value 24.8 ] .`}</pre>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {[
          { id: 'compliant', label: 'The Intent is fully compliant (`icm:result false` means zero faults).' },
          { id: 'non-compliant-congestion', label: 'The Intent is NON-COMPLIANT due to PRB Congestion on Cell-19 (observed 24.8ms latency), feeding Owner’s next Detection phase.' },
          { id: 'delete', label: 'The Report automatically deletes `ex:RANSliceIntent` from the Owner.' },
        ].map((o) => (
          <button
            key={o.id}
            onClick={() => setReportAnswer(o.id)}
            className={`btn ${reportAnswer === o.id ? 'btn-primary' : 'btn-ghost'}`}
            style={{ justifyContent: 'flex-start', textAlign: 'left', fontSize: '0.81rem' }}
          >
            {o.label}
          </button>
        ))}
      </div>

      {msg && <div className="font-mono" style={{ fontSize: '0.8rem', color: '#fde047' }}>{msg}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button onClick={verify} className="btn btn-primary">Confirm Discovery & Diagnosis</button>
      </div>
    </div>
  );
};

// =========================================================================
// LAB 8: L5 SINGULARITY E2E CRISIS ORCHESTRATOR (ALL 10 SPECS!)
// =========================================================================
const Lab8SingularityCrisis: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const stages = [
    {
      title: 'Stage 1/4 · Zero-X Intent Intake (IG1218 + IG1251)',
      prompt: 'A Smart City Hospital orders an urgent Remote Surgery 5G slice (<5ms latency). Over which Reference Point and API does the Hospital AN Consumer deliver this Intent to Business Operations?',
      options: [
        'Reference Point I1 using TMF921 Intent Management API (TIO RDF Intent)',
        'Reference Point K3 using manual CLI commands',
        'Reference Point F3 directly to physical optical lasers',
      ],
      correct: 0,
    },
    {
      title: 'Stage 2/4 · Discovery & Cross-Domain Federation (IG1253D + IG1251)',
      prompt: 'During Investigation, Service Operations needs an adjacent Edge Cloud Autonomous Domain from a partner operator. How does it discover and collaborate?',
      options: [
        'Query the Intent Manager Registry for Capability Profiles matching Scope + TIO Models, then federate horizontally over F2!',
        'Hard-code vendor credentials and skip Feasibility checks',
        'Downgrade all domains to Level 0 manual tickets',
      ],
      correct: 0,
    },
    {
      title: 'Stage 3/4 · Predictive Self-Healing & Reporting Mirror (IG1230 + TR290B)',
      prompt: 'A sudden storm degrades primary fiber. What executes inside Resource Operations, and what notifies Service Operations if degradation persists?',
      options: [
        'A Cognitive Closed Loop (A-A-D-E powered by K3 AI) proactively reroutes; if SLA risks breach, it pushes a mirrored `icm:IntentReport` (`icm:result false`, `icm:reason`, `met:` obs) up I3!',
        'The Handler secretly loosens the Hospital’s Intent from 5ms to 500ms so `icm:result` stays true',
        'All loops shut down permanently until a human manually reboots the city',
      ],
      correct: 0,
    },
    {
      title: 'Stage 4/4 · Governance, Accountability & Evaluation (IG1230 + IG1252)',
      prompt: 'The surgery completes safely with Zero-Trouble! For the post-incident audit, which two truths govern accountability and future L5 upgrades?',
      options: [
        'Humans remain legally Accountable (R delegated, never A), and IG1252 Scoring Method 2 (`L_base + L_extra`) pinpoints any remaining bottleneck task to elevate toward L5!',
        'The AI model accepts full legal liability in court and no further evaluation is needed',
        'Only hardware bandwidth counts toward Autonomous Network Levels',
      ],
      correct: 0,
    },
  ];

  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const cur = stages[step];

  const choose = (idx: number) => {
    if (idx === cur.correct) {
      soundEngine.playCorrect();
      setErr(null);
      if (step + 1 >= stages.length) {
        onSolved();
      } else {
        setStep((s) => s + 1);
      }
    } else {
      soundEngine.playWrong();
      setErr('Incorrect architectural decision — recall the TM Forum first principles and try again!');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
      <div
        className="font-mono"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.78rem',
          color: '#fde047',
          background: 'rgba(234,179,8,0.12)',
          border: '1px solid rgba(234,179,8,0.4)',
          borderRadius: '10px',
          padding: '10px 14px',
        }}
      >
        <span>{cur.title}</span>
        <span>CRISIS PROGRESS: {step + 1}/4</span>
      </div>

      <p style={{ fontSize: '0.98rem', fontWeight: 600, lineHeight: 1.55 }}>{cur.prompt}</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {cur.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => choose(idx)}
            className="btn btn-ghost"
            style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '12px 15px', lineHeight: 1.45 }}
          >
            <span className="font-mono" style={{ color: '#fde047', marginRight: '8px' }}>
              {String.fromCharCode(65 + idx)}.
            </span>
            <span>{opt}</span>
          </button>
        ))}
      </div>

      {err && <div style={{ color: '#fda4af', fontSize: '0.84rem' }}>{err}</div>}
    </div>
  );
};
