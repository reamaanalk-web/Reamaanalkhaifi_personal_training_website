// The client's own note on each exercise: saved shortly after typing stops, when leaving the screen or the app,
// and always before the workout is finished. Same rules as the web app's player (vDo in app/app.js).
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { saveExNote, type ExNote } from './workouts';

type Ex = { id: string; name: string };
export type NoteState = 'saving' | 'saved' | 'note_not_saved';

export function useExerciseNotes(uid: string | undefined, assignmentId: string) {
  const [ready, setReady] = useState(false);                         // false until the notes are loaded (or the setup is missing)
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [states, setStates] = useState<Record<string, NoteState | undefined>>({});
  const text = useRef<Record<string, string>>({});
  const sent = useRef<Record<string, string>>({});
  const names = useRef<Record<string, string>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const busy = useRef<Record<string, Promise<void>>>({});

  const load = useCallback((rows: ExNote[] | null) => {
    if (!rows) return;
    const m: Record<string, string> = {};
    rows.forEach(n => { if (n.workout_exercise_id) { m[n.workout_exercise_id] = n.note; names.current[n.workout_exercise_id] = n.exercise_name; } });
    text.current = { ...m }; sent.current = { ...m }; setTexts(m); setReady(true);
  }, []);

  const save = useCallback((exId: string): Promise<void> => {
    clearTimeout(timers.current[exId]);
    // one save at a time per exercise, so an older text can never land after a newer one
    return (busy.current[exId] = (busy.current[exId] || Promise.resolve()).catch(() => {}).then(async () => {
      const note = (text.current[exId] || '').trim();
      if (!uid || note === (sent.current[exId] || '')) return;
      const mark = (s: NoteState) => setStates(m => ({ ...m, [exId]: s }));
      mark('saving');
      try { await saveExNote(uid, { assignment_id: assignmentId, workout_exercise_id: exId, exercise_name: names.current[exId], note }); sent.current[exId] = note; mark('saved'); }
      catch (e) { mark('note_not_saved'); throw e; }
    }));
  }, [uid, assignmentId]);

  const saveAll = useCallback(() => Promise.all(Object.keys(text.current).map(save)).then(() => {}), [save]);

  const change = (e: Ex, v: string) => {
    text.current[e.id] = v; names.current[e.id] = e.name;
    setTexts(m => ({ ...m, [e.id]: v })); setStates(m => ({ ...m, [e.id]: undefined }));
    clearTimeout(timers.current[e.id]); timers.current[e.id] = setTimeout(() => { save(e.id).catch(() => {}); }, 800);
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s !== 'active') saveAll().catch(() => {}); });
    return () => { sub.remove(); saveAll().catch(() => {}); };
  }, [saveAll]);

  return { ready, texts, states, load, change, saveAll };
}
