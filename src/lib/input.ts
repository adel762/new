export interface CharacterController {
  position: { x: number; y: number; z: number };
  heading: number;
  mode: 'walk' | 'sit' | 'dance';
  danceTime: number;
}

export class InputState {
  keys = new Set<string>();
  dancePressed = false;
  ePressed = false;

  attach(isBlocked?: () => boolean) {
    const shouldIgnore = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return true;
      return isBlocked?.() ?? false;
    };
    const down = (e: KeyboardEvent) => {
      if (shouldIgnore(e)) {
        this.keys.clear();
        return;
      }
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e'].includes(k)) {
        e.preventDefault();
      }
      if (k === ' ' && !this.keys.has(' ')) this.dancePressed = true;
      if (k === 'e' && !e.repeat) this.ePressed = true;
      this.keys.add(k);
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
    const blur = () => this.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }
}
