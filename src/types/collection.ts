export const CATEGORIAS = ['Clube', 'Seleção'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const UNIFORMES = ['Titular', 'Reserva', 'Terceiro'] as const;
export type Uniforme = (typeof UNIFORMES)[number];

export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'Infantil'] as const;
export type Tamanho = (typeof TAMANHOS)[number];

export const ESTADOS = [
  'Nova com etiqueta',
  'Excelente',
  'Muito boa',
  'Boa',
  'Regular',
] as const;
export type EstadoConservacao = (typeof ESTADOS)[number];

export const TIPOS = ['Torcedor', 'Jogador', 'Retrô'] as const;
export type TipoCamisa = (typeof TIPOS)[number];

/**
 * Verbatim validation constants synchronized with firebase-blueprint.json & firestore.rules.
 */
export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  IMAGE_DATA_URL_PATTERN: /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/,
  ID_MAX: 128,
  PROFILE_NOME_MAX: 50,
  PROFILE_BIO_MAX: 300,
  NOME_MAX: 80,
  PAIS_MAX: 80,
  TEMPORADA_MAX: 80,
  MARCA_MAX: 80,
  JOGADOR_MAX: 80,
  NUMERO_MAX: 20,
  ANO_MAX: 20,
  DATA_MAX: 20,
  HISTORIA_MAX: 3000,
  OBS_MAX: 3000,
  MONEY_MAX: 100000000,
  THUMB_MAX_CHARS: 60000,
  PHOTO_MAX_CHARS: 220000,
  FOTO_IDS_MAX: 12,
  HIST_MAX: 50,
} as const;

export interface ValueHistoryEntry {
  d: string; // YYYY-MM-DD
  v: number;
}

export interface CollectorProfile {
  ownerId: string;
  nome: string;
  bio: string;
  updatedAt?: unknown;
}

export interface Camisa {
  id: string;
  ownerId: string;
  nome: string;
  categoria: Categoria;
  pais: string;
  temporada: string;
  uniforme: Uniforme;
  marca: string;
  jogador: string;
  numero: string;
  tamanho: Tamanho;
  estado: EstadoConservacao;
  tipo: TipoCamisa;
  ano: string;
  data: string;
  pago: number;
  valor: number;
  historia: string;
  obs: string;
  fav: boolean;
  rara: boolean;
  thumb: string;
  fotoIds: string[];
  hist: ValueHistoryEntry[];
  criado: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CamisaFormData = Omit<
  Camisa,
  'id' | 'ownerId' | 'fav' | 'rara' | 'thumb' | 'fotoIds' | 'hist' | 'criado' | 'createdAt' | 'updatedAt'
>;

export interface CamisaFoto {
  id: string;
  ownerId: string;
  camisaId: string;
  d: string;
  order: number;
  createdAt?: unknown;
}

export interface BackupPayload {
  perfil?: {
    nome?: string;
    bio?: string;
  };
  camisas: Array<Partial<Camisa> & { id?: string; fotos?: string[] }>;
  fotos?: Array<{ id?: string; camisaId?: string; d?: string; order?: number }>;
}

export interface CollectionFilters {
  q: string;
  clube: string;
  selecao: string;
  pais: string;
  temporada: string;
  marca: string;
  uniforme: string;
  estado: string;
  marcada: '' | 'fav' | 'rara';
}

export const EMPTY_FILTERS: CollectionFilters = {
  q: '',
  clube: '',
  selecao: '',
  pais: '',
  temporada: '',
  marca: '',
  uniforme: '',
  estado: '',
  marcada: '',
};

export type AppRoute =
  | { view: 'painel' }
  | { view: 'colecao' }
  | { view: 'nova' }
  | { view: 'editar'; id: string }
  | { view: 'camisa'; id: string }
  | { view: 'estatisticas' }
  | { view: 'perfil' };

export const EXPORT_COLUMNS: Array<{ key: keyof Camisa; label: string }> = [
  { key: 'nome', label: 'Clube ou seleção' },
  { key: 'categoria', label: 'Categoria' },
  { key: 'pais', label: 'País' },
  { key: 'temporada', label: 'Temporada' },
  { key: 'uniforme', label: 'Uniforme' },
  { key: 'marca', label: 'Fabricante' },
  { key: 'jogador', label: 'Jogador' },
  { key: 'numero', label: 'Número' },
  { key: 'tamanho', label: 'Tamanho' },
  { key: 'estado', label: 'Conservação' },
  { key: 'tipo', label: 'Tipo de camisa' },
  { key: 'ano', label: 'Ano de aquisição' },
  { key: 'data', label: 'Data de aquisição' },
  { key: 'pago', label: 'Valor pago (R$)' },
  { key: 'valor', label: 'Valor estimado (R$)' },
  { key: 'historia', label: 'História ou descrição' },
  { key: 'obs', label: 'Observações particulares' },
];
