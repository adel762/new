const SRC = '/models/music.mp3';
const VOLUME = 0.35;

let audio: HTMLAudioElement | null = null;

function ensureAudio(): HTMLAudioElement | null {
  if (typeof document === 'undefined') return null;
  if (!audio) {
    const el = document.createElement('audio');
    el.src = SRC;
    el.loop = true;
    el.volume = VOLUME;
    el.preload = 'auto';
    document.body.appendChild(el);
    audio = el;
  }
  return audio;
}

export function startMusic(): void {
  const el = ensureAudio();
  if (!el) return;
  void el.play().catch(() => {});
}

export function stopMusic(): void {
  if (!audio) return;
  audio.pause();
}
