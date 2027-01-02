export const ITEM_CATEGORIES = [
  'camisa',
  'card',
  'album',
  'fotoJogador',
  'jogo',
  'estadio',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  camisa: 'Camisas de futebol',
  card: 'Cards esportivos',
  album: 'Álbuns de figurinhas',
  fotoJogador: 'Fotos com jogadores',
  jogo: 'Jogos que já fui',
  estadio: 'Estádios visitados',
};

export const CATEGORY_SHORT_LABELS: Record<ItemCategory, string> = {
  camisa: 'Camisas',
  card: 'Cards',
  album: 'Álbuns',
  fotoJogador: 'Fotos c/ jogadores',
  jogo: 'Jogos',
  estadio: 'Estádios',
};

export const CATEGORY_SINGULAR: Record<ItemCategory, string> = {
  camisa: 'Camisa de futebol',
  card: 'Card esportivo',
  album: 'Álbum de figurinhas',
  fotoJogador: 'Foto com jogador',
  jogo: 'Jogo',
  estadio: 'Estádio',
};

export const TAMANHOS_CAMISA = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'Infantil'] as const;

export const MODELOS_SUGESTAO = [
  'Titular',
  'Reserva',
  'Terceiro',
  'Goleiro',
  'Treino',
  'Edição especial',
  'Retrô',
] as const;

export const ESTADOS_CONSERVACAO = [
  'Lacrado ou com etiqueta',
  'Nova com etiqueta',
  'Excelente',
  'Muito boa',
  'Boa',
  'Regular',
] as const;

export const LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  IMAGE_DATA_URL_PATTERN: /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/,
  ID_MAX: 128,
  SHORT_MAX: 80,
  MEDIUM_MAX: 160,
  LONG_MAX: 4000,
  STICKERS_LIST_MAX: 8000,
  MAX_PHOTOS_PER_ITEM: 20,
  PHOTO_MAX_CHARS: 220000,
  THUMB_MAX_CHARS: 52000,
} as const;

export interface CollectorProfile {
  nome: string;
  bio: string;
}

export interface AcervoFoto {
  id: string;
  itemId: string;
  d: string;
  label?: string; // e.g. 'frente', 'costas', 'ingresso', 'dia'
  order: number;
}

interface BaseItem {
  id: string;
  categoria: ItemCategory;
  fav: boolean;
  thumb: string;
  fotoIds: string[];
  criado: number;
  atualizado: number;
}

export interface CamisaItem extends BaseItem {
  categoria: 'camisa';
  nome: string; // time ou seleção
  temporada: string;
  modelo: string;
  marca: string;
  jogador: string;
  numero: string;
  tamanho: string;
  estado: string;
  observacoes: string;
}

export interface CardItem extends BaseItem {
  categoria: 'card';
  nome: string; // atleta
  time: string;
  colecao: string;
  ano: string;
  numero: string;
  marca: string; // fabricante
  estado: string;
  observacoes: string;
}

export interface AlbumItem extends BaseItem {
  categoria: 'album';
  nome: string;
  competicao: string;
  ano: string;
  editora: string;
  totalFigurinhas: number;
  tenhoFigurinhas: number;
  faltam: string;
  repetidas: string;
  observacoes: string;
}

export interface FotoJogadorItem extends BaseItem {
  categoria: 'fotoJogador';
  nome: string; // nome do jogador
  time: string;
  data: string;
  local: string;
  historia: string;
}

export interface JogoItem extends BaseItem {
  categoria: 'jogo';
  times: string; // e.g. "Flamengo x Palmeiras"
  placar: string; // e.g. "2 x 1"
  competicao: string;
  data: string;
  estadioId: string; // links automatically to EstadioItem.id
  estadioNome: string; // denormalized fallback / display name
  comQuemFui: string;
  lembrancas: string;
  ingressoFotoId: string;
}

export interface EstadioItem extends BaseItem {
  categoria: 'estadio';
  nome: string;
  cidade: string;
  pais: string;
  observacoes: string;
}

export type AcervoItem =
  | CamisaItem
  | CardItem
  | AlbumItem
  | FotoJogadorItem
  | JogoItem
  | EstadioItem;

export interface AcervoFilters {
  q: string;
  categoria: '' | ItemCategory;
  favOnly: boolean;
  ano: string;
  marca: string;
  estado: string;
  competicao: string;
  estadio: string;
  pais: string;
}

export const EMPTY_FILTERS: AcervoFilters = {
  q: '',
  categoria: '',
  favOnly: false,
  ano: '',
  marca: '',
  estado: '',
  competicao: '',
  estadio: '',
  pais: '',
};

export type AppRoute =
  | { view: 'painel' }
  | { view: 'sala'; categoria: ItemCategory }
  | { view: 'colecao' }
  | { view: 'nova'; presetCategory?: ItemCategory }
  | { view: 'editar'; id: string }
  | { view: 'item'; id: string }
  | { view: 'estatisticas' }
  | { view: 'perfil' };

export interface BackupV2 {
  versao: 2;
  exportadoEm: string;
  perfil: CollectorProfile;
  itens: AcervoItem[];
  fotos: AcervoFoto[];
}

export function getItemDisplayTitle(item: AcervoItem): string {
  if (item.categoria === 'jogo') return item.times || 'Jogo';
  return item.nome || CATEGORY_SINGULAR[item.categoria];
}

export function getItemDisplayYear(item: AcervoItem): string {
  switch (item.categoria) {
    case 'camisa':
      return item.temporada;
    case 'card':
    case 'album':
      return item.ano;
    case 'fotoJogador':
    case 'jogo':
      return item.data ? item.data.slice(0, 4) : '';
    case 'estadio':
      return '';
  }
}

export function getItemBrand(item: AcervoItem): string {
  switch (item.categoria) {
    case 'camisa':
    case 'card':
      return item.marca;
    case 'album':
      return item.editora;
    default:
      return '';
  }
}

export function getItemCondition(item: AcervoItem): string {
  if (item.categoria === 'camisa' || item.categoria === 'card') return item.estado;
  return '';
}

export function getItemCompetition(item: AcervoItem): string {
  if (item.categoria === 'album' || item.categoria === 'jogo') return item.competicao;
  return '';
}

export function getAlbumProgress(album: AlbumItem): number {
  if (!album.totalFigurinhas || album.totalFigurinhas <= 0) return 0;
  return Math.min(100, Math.round((album.tenhoFigurinhas / album.totalFigurinhas) * 100));
}

export function isItemLinkedToEstadio(jogo: JogoItem, estadio: EstadioItem): boolean {
  if (jogo.estadioId && jogo.estadioId === estadio.id) return true;
  if (
    !jogo.estadioId &&
    jogo.estadioNome.trim().toLowerCase() === estadio.nome.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}
