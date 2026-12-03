export type CharacterId = 'mohamed' | 'noor';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  arabic: string;
  model: string;
  blurb: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  mohamed: {
    id: 'mohamed',
    name: 'Mohamed',
    arabic: 'محمد',
    model: '/models/mohamed.glb',
    blurb: 'A cozy gentleman ready to wander the gallery with you.',
  },
  noor: {
    id: 'noor',
    name: 'Noor',
    arabic: 'نور',
    model: '/models/noor.glb',
    blurb: 'An elegant lady to stroll the museum halls beside.',
  },
};

export const CHARACTER_LIST: CharacterDef[] = [CHARACTERS.mohamed, CHARACTERS.noor];

export function sanitizeCharacter(v: unknown): CharacterId {
  return v === 'mohamed' ? 'mohamed' : 'noor';
}
