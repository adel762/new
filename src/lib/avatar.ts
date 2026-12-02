export type CharacterId = 'youssef' | 'wesal';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  arabic: string;
  model: string;
  blurb: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  youssef: {
    id: 'youssef',
    name: 'Youssef',
    arabic: 'يوسف',
    model: '/models/youssef.glb',
    blurb: 'A cozy gentleman ready to wander the gallery with you.',
  },
  wesal: {
    id: 'wesal',
    name: 'Wesal',
    arabic: 'وصال',
    model: '/models/wesal.glb',
    blurb: 'An elegant lady to stroll the museum halls beside.',
  },
};

export const CHARACTER_LIST: CharacterDef[] = [CHARACTERS.youssef, CHARACTERS.wesal];

export function sanitizeCharacter(v: unknown): CharacterId {
  return v === 'youssef' ? 'youssef' : 'wesal';
}
