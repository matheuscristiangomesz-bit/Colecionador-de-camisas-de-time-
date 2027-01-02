import type { ItemCategory } from '../types/acervo';

export interface MuseumRoomMeta {
  categoria: ItemCategory;
  roman: string;
  wing: string;
  salaTitle: string;
  plaqueTitle: string;
  description: string;
  shortDesc: string;
  accentGlow: string;
  frameHint: string;
}

export const MUSEUM_ROOMS: MuseumRoomMeta[] = [
  {
    categoria: 'camisa',
    roman: 'Sala I',
    wing: 'Ala Leste',
    salaTitle: 'Sala das Camisas',
    plaqueTitle: 'Camisas',
    description: 'Mantos históricos de clubes e seleções emoldurados com frente, costas e memórias de época.',
    shortDesc: 'Mantos de clubes e seleções',
    accentGlow: 'rgba(229, 198, 118, 0.24)',
    frameHint: 'Moldura de parede',
  },
  {
    categoria: 'card',
    roman: 'Sala II',
    wing: 'Ala Leste',
    salaTitle: 'Sala dos Cards',
    plaqueTitle: 'Cards',
    description: 'Cards esportivos preservados em vitrine, organizados por atleta, coleção, ano e fabricante.',
    shortDesc: 'Edições e atletas em vitrine',
    accentGlow: 'rgba(212, 175, 85, 0.22)',
    frameHint: 'Vitrine iluminada',
  },
  {
    categoria: 'album',
    roman: 'Sala III',
    wing: 'Ala Sul',
    salaTitle: 'Sala dos Álbuns de Figurinhas',
    plaqueTitle: 'Álbuns de Figurinhas',
    description: 'Álbuns clássicos e atuais com progresso de coleção, figurinhas que faltam e repetidas.',
    shortDesc: 'Páginas, progresso e trocas',
    accentGlow: 'rgba(229, 198, 118, 0.2)',
    frameHint: 'Vitrine de mesa',
  },
  {
    categoria: 'fotoJogador',
    roman: 'Sala IV',
    wing: 'Ala Sul',
    salaTitle: 'Galeria de Fotos com Jogadores',
    plaqueTitle: 'Fotos com Jogadores',
    description: 'Encontros guardados para sempre, com data, local e a história por trás de cada registro.',
    shortDesc: 'Encontros e histórias',
    accentGlow: 'rgba(240, 218, 154, 0.2)',
    frameHint: 'Retrato emoldurado',
  },
  {
    categoria: 'jogo',
    roman: 'Sala V',
    wing: 'Ala Oeste',
    salaTitle: 'Sala dos Jogos que Já Fui',
    plaqueTitle: 'Jogos que Já Fui',
    description: 'Partidas vividas na arquibancada, com ingressos, fotos do dia, placares e lembranças.',
    shortDesc: 'Ingressos e memórias do dia',
    accentGlow: 'rgba(212, 175, 85, 0.22)',
    frameHint: 'Relicário de partida',
  },
  {
    categoria: 'estadio',
    roman: 'Sala VI',
    wing: 'Ala Oeste',
    salaTitle: 'Pavilhão dos Estádios',
    plaqueTitle: 'Estádios',
    description: 'Arenas visitadas pelo mundo, ligadas automaticamente a todos os jogos assistidos em cada uma.',
    shortDesc: 'Arenas e jogos vinculados',
    accentGlow: 'rgba(229, 198, 118, 0.23)',
    frameHint: 'Placa de visita',
  },
];

export function getMuseumRoom(categoria: ItemCategory): MuseumRoomMeta {
  return MUSEUM_ROOMS.find((r) => r.categoria === categoria) ?? MUSEUM_ROOMS[0];
}

export function formatItemCountLabel(count: number): string {
  return count === 1 ? '1 peça' : `${count} peças`;
}

const MOTION_STORAGE_KEY = 'meu_acervo_reduce_motion_v1';

export function loadReduceMotionPref(): boolean {
  try {
    const saved = localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function saveReduceMotionPref(enabled: boolean): void {
  try {
    localStorage.setItem(MOTION_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-reduce-motion', enabled ? 'true' : 'false');
  }
}
