import React from 'react';
import { CloudDrizzle, Smile, Sparkles, Wind } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { MOODS, moodLabel, moodTone, recentPattern } from '../live/mood';
import type { MoodEntry, MoodId, MoodState } from '../live/mood';

const ICONS: Record<MoodId, LucideIcon> = { motivado: Sparkles, tranquilo: Smile, preocupado: CloudDrizzle, abrumado: Wind };

/**
 * «¿Cómo te sientes hoy con tu dinero?»: emoción declarada (botones con aria-pressed) y,
 * si no hay, la inferida con su razón. El mensaje de apoyo cambia de tono según el estado.
 */
export function MoodCheckIn({ state, history, busy, onChoose }: {
  state: MoodState | null; history: MoodEntry[]; busy: boolean; onChoose: (mood: MoodId) => void;
}) {
  const tone = moodTone(state);
  const pattern = recentPattern(history);
  const declared = state?.source === 'declared' ? state.mood : null;
  return <section className={`av-card av-mood ${tone.calm ? 'av-mood-calm' : ''}`} aria-labelledby="av-mood-title">
    <h2 id="av-mood-title">¿Cómo te sientes hoy con tu dinero?</h2>
    <div className="av-mood-options" role="group" aria-label="Elige cómo te sientes hoy">
      {MOODS.map(({ id, label, hint }) => {
        const Icon = ICONS[id];
        return <button key={id} type="button" className={`av-secondary av-mood-option av-mood-${id}`} aria-pressed={declared === id} disabled={busy} onClick={() => onChoose(id)}>
          <Icon size={24} aria-hidden="true" /><span><strong>{label}</strong><small>{hint}</small></span>
        </button>;
      })}
    </div>
    <p className="av-mood-message" role="status" aria-live="polite">{tone.message}</p>
    {state?.source === 'inferred' && <p className="av-note">Es una suposición a partir de tus registros: {moodLabel(state.mood).toLowerCase()}. Si no es así, elige cómo te sientes.</p>}
    {pattern && <p className="av-note">En tus últimos registros elegiste «{moodLabel(pattern.mood)}» {pattern.count} veces.{pattern.mood === 'preocupado' || pattern.mood === 'abrumado' ? ' Si quieres, el asistente puede ayudarte a armar un plan sencillo.' : ''}</p>}
  </section>;
}
