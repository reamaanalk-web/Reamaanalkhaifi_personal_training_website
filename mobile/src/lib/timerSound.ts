// The timer's sounds: a bell at the start, ticks for the last 3 seconds, and three bells when time is up.
// The files are the web app's sounds (made in app/app.js) saved as WAVs. On or off is remembered on the phone.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const FILES = {
  rest: require('../../assets/sounds/timer-rest.wav'),
  go: require('../../assets/sounds/timer-go.wav'),
  tick: require('../../assets/sounds/timer-tick.wav'),
  over: require('../../assets/sounds/timer-over.wav'),
};
export type TimerSound = keyof typeof FILES;

let players: Record<TimerSound, AudioPlayer> | null = null;
let on = true;

// load once, before the first timer, so the first bell isn't late
export async function loadTimerSounds() {
  if (players) return;
  try {
    players = { rest: createAudioPlayer(FILES.rest), go: createAudioPlayer(FILES.go), tick: createAudioPlayer(FILES.tick), over: createAudioPlayer(FILES.over) };
    // heard even with the iPhone on silent, and without stopping the music someone trains to
    await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' });
  } catch { /* the timer still works without sound */ }
  try { on = (await AsyncStorage.getItem('timer-sound')) !== 'off'; } catch {}
}

export const timerSoundOn = () => on;
export function setTimerSoundOn(v: boolean) {
  on = v;
  AsyncStorage.setItem('timer-sound', v ? 'on' : 'off').catch(() => {});
  if (!v) stopTimerSounds();
}

export async function playTimerSound(name: TimerSound) {
  const p = players?.[name];
  if (!on || !p) return;
  try { await p.seekTo(0); p.play(); } catch {}
}

export function stopTimerSounds() {
  if (players) Object.values(players).forEach(p => { try { p.pause(); } catch {} });
}
