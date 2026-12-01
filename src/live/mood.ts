/**
 * Personalización emocional (PC4: «emociones declaradas o inferidas»).
 *
 * - Declarada: el usuario responde «¿Cómo te sientes hoy con tu dinero?». Se guarda en su
 *   perfil persistente (profile.preferences.moods), una por día, las últimas 30.
 * - Inferida: si hoy no declaró nada, se estima con señales de la semana (presupuesto,
 *   ahorro, actividad). Siempre se presenta como suposición y nunca con juicios.
 *
 * El estado vigente adapta el tono del inicio, de los avisos y del asistente de IA
 * (diseño emocional, nivel reflexivo de Norman). Funciones puras: se prueban sin navegador.
 */

export type MoodId = 'motivado' | 'tranquilo' | 'preocupado' | 'abrumado';
export interface MoodEntry { day: string; mood: MoodId; }
export interface MoodState { mood: MoodId; source: 'declared' | 'inferred'; reason: string; }

export const MOODS: readonly { id: MoodId; label: string; hint: string }[] = [
  { id: 'motivado', label: 'Motivado', hint: 'Con ganas de avanzar' },
  { id: 'tranquilo', label: 'Tranquilo', hint: 'Todo bajo control' },
  { id: 'preocupado', label: 'Preocupado', hint: 'Algo me inquieta' },
  { id: 'abrumado', label: 'Abrumado', hint: 'Es demasiado ahora' },
];
const IDS = new Set(MOODS.map(m => m.id));
export const isMood = (value: unknown): value is MoodId => typeof value === 'string' && IDS.has(value as MoodId);
export const moodLabel = (mood: MoodId) => MOODS.find(m => m.id === mood)?.label || mood;
const MAX_HISTORY = 30;

/** Historial guardado en las preferencias, tolerante a datos ausentes o inválidos. */
export function moodHistory(preferences: unknown): MoodEntry[] {
  const raw = (preferences as { moods?: unknown } | null)?.moods;
  if (!Array.isArray(raw)) return [];
  return raw.filter((e): e is MoodEntry => !!e && typeof e === 'object' && typeof (e as MoodEntry).day === 'string' && isMood((e as MoodEntry).mood)).slice(-MAX_HISTORY);
}

/** Registra (o reemplaza) la emoción del día y conserva las últimas 30. */
export function recordMood(history: MoodEntry[], day: string, mood: MoodId): MoodEntry[] {
  return [...history.filter(e => e.day !== day), { day, mood }].sort((a, b) => a.day.localeCompare(b.day)).slice(-MAX_HISTORY);
}

export interface WeekSignals { spent: number; budget: number; saved: number; movements: number; }

/** Estimación prudente a partir de la semana. Devuelve null si no hay señales suficientes. */
export function inferMood({ spent, budget, saved, movements }: WeekSignals): MoodState | null {
  if (budget > 0 && spent > budget * 1.15) return { mood: 'preocupado', source: 'inferred', reason: 'tus gastos de esta semana pasaron tu presupuesto' };
  if (saved > 0 && (budget <= 0 || spent <= budget)) return { mood: 'motivado', source: 'inferred', reason: 'esta semana sumaste ahorro a tus metas' };
  if (movements >= 3 && budget > 0 && spent <= budget * 0.8) return { mood: 'tranquilo', source: 'inferred', reason: 'tus gastos van dentro de tu presupuesto' };
  return null;
}

/** Lo declarado hoy manda; si no, lo inferido. */
export function currentMood(history: MoodEntry[], today: string, inferred: MoodState | null): MoodState | null {
  const declared = history.find(e => e.day === today);
  if (declared) return { mood: declared.mood, source: 'declared', reason: 'lo elegiste hoy' };
  return inferred;
}

/** Cuántas veces declaró cada emoción en los últimos 7 registros (para el resumen reflexivo). */
export function recentPattern(history: MoodEntry[]): { mood: MoodId; count: number } | null {
  const counts = new Map<MoodId, number>();
  for (const e of history.slice(-7)) counts.set(e.mood, (counts.get(e.mood) || 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] >= 3 ? { mood: top[0], count: top[1] } : null;
}

/** Tono de la app según el estado: mensaje de apoyo y si conviene simplificar. Sin juicios. */
export function moodTone(state: MoodState | null): { message: string; calm: boolean } {
  if (!state) return { message: '¿Cómo te sientes hoy con tu dinero? Contármelo me ayuda a acompañarte mejor.', calm: false };
  const guess = state.source === 'inferred' ? `Por lo que veo (${state.reason}), ` : '';
  switch (state.mood) {
    case 'motivado': return { message: `${guess}${guess ? 'parece que vas con buen ritmo' : 'Qué bueno verte con ganas'}. Aprovecha para darle un empujón a tu meta más cercana.`, calm: false };
    case 'tranquilo': return { message: `${guess}${guess ? 'todo parece en orden' : 'Me alegra que estés tranquilo'}. Mantener el registro diario es lo que más ayuda.`, calm: false };
    case 'preocupado': return { message: `${guess}${guess ? 'quizá esta semana te preocupe un poco' : 'Entiendo que algo te preocupe'}. Vamos paso a paso: revisar tus gastos de la semana ya es un buen avance.`, calm: true };
    case 'abrumado': return { message: `${guess}${guess ? 'quizá todo se sienta mucho' : 'Está bien sentirse así'}. Hoy basta con una sola cosa pequeña; el resto puede esperar.`, calm: true };
  }
}

/** Indicación para el asistente de IA: ajusta el tono, nunca el contenido de las cifras. */
export function moodForAssistant(state: MoodState | null): { estado: MoodId; origen: 'declarado' | 'inferido' } | undefined {
  return state ? { estado: state.mood, origen: state.source === 'declared' ? 'declarado' : 'inferido' } : undefined;
}

/** Señales de la semana (lunes a hoy, solo movimientos propios vigentes). */
export function weekSignals(movements: { type: string; amount: number; occurred_on: string; reversed_at: string | null }[], budget: number, today: string): WeekSignals {
  const anchor = new Date(`${today}T12:00:00Z`);
  anchor.setUTCDate(anchor.getUTCDate() - ((anchor.getUTCDay() + 6) % 7));
  const monday = anchor.toISOString().slice(0, 10);
  const week = movements.filter(m => !m.reversed_at && m.occurred_on >= monday && m.occurred_on <= today);
  const sum = (type: string) => Math.round(week.filter(m => m.type === type).reduce((total, m) => total + m.amount, 0) * 100) / 100;
  return { spent: sum('expense'), saved: sum('savings'), budget, movements: week.length };
}
