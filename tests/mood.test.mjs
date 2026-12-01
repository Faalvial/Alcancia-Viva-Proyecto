import test from 'node:test';
import assert from 'node:assert/strict';
import { currentMood, inferMood, moodForAssistant, moodHistory, moodTone, recentPattern, recordMood, weekSignals } from '../src/live/mood.ts';

test('la emoción declarada se guarda una vez por día, con historial de 30', () => {
  let history = [];
  history = recordMood(history, '2026-12-01', 'preocupado');
  history = recordMood(history, '2026-12-01', 'tranquilo');
  assert.deepEqual(history, [{ day: '2026-12-01', mood: 'tranquilo' }]);
  for (let i = 1; i <= 40; i++) history = recordMood(history, `2026-10-${String(i).padStart(2, '0')}`, 'motivado');
  assert.equal(history.length, 30);
  assert.deepEqual(moodHistory({ moods: [{ day: 'x', mood: 'feliz' }, { day: '2026-12-01', mood: 'abrumado' }] }), [{ day: '2026-12-01', mood: 'abrumado' }]);
  assert.deepEqual(moodHistory(null), []);
});

test('se infiere con prudencia a partir de la semana', () => {
  assert.equal(inferMood({ spent: 400, budget: 300, saved: 0, movements: 5 }).mood, 'preocupado');
  assert.equal(inferMood({ spent: 100, budget: 300, saved: 50, movements: 2 }).mood, 'motivado');
  assert.equal(inferMood({ spent: 100, budget: 300, saved: 0, movements: 4 }).mood, 'tranquilo');
  assert.equal(inferMood({ spent: 0, budget: 300, saved: 0, movements: 0 }), null);
});

test('lo declarado hoy manda sobre lo inferido y el tono se adapta sin juicios', () => {
  const inferred = inferMood({ spent: 400, budget: 300, saved: 0, movements: 5 });
  assert.equal(currentMood([{ day: '2026-12-01', mood: 'motivado' }], '2026-12-01', inferred).source, 'declared');
  assert.equal(currentMood([{ day: '2026-11-30', mood: 'motivado' }], '2026-12-01', inferred).source, 'inferred');
  for (const mood of ['motivado', 'tranquilo', 'preocupado', 'abrumado']) {
    for (const source of ['declared', 'inferred']) {
      const tone = moodTone({ mood, source, reason: 'una razón' });
      assert.doesNotMatch(tone.message, /demasiado|mal |culpa|error/i);
      assert.equal(tone.calm, mood === 'preocupado' || mood === 'abrumado');
    }
  }
  assert.match(moodTone(null).message, /¿Cómo te sientes/);
  assert.deepEqual(moodForAssistant({ mood: 'abrumado', source: 'inferred', reason: '' }), { estado: 'abrumado', origen: 'inferido' });
  assert.deepEqual(recentPattern([{ day: '1', mood: 'preocupado' }, { day: '2', mood: 'preocupado' }, { day: '3', mood: 'preocupado' }]), { mood: 'preocupado', count: 3 });
});

test('las señales de la semana cuentan de lunes a hoy y sin revertidos', () => {
  const m = (type, amount, occurred_on, reversed_at = null) => ({ type, amount, occurred_on, reversed_at });
  // 2026-12-02 es miércoles: la semana empieza el lunes 30 de noviembre.
  const signals = weekSignals([m('expense', 10, '2026-11-30'), m('expense', 5, '2026-11-29'), m('savings', 20, '2026-12-01'), m('expense', 99, '2026-12-01', 'x')], 300, '2026-12-02');
  assert.deepEqual(signals, { spent: 10, saved: 20, budget: 300, movements: 2 });
});
