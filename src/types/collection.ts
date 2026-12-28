export const ITEM_KINDS = ['Camisa', 'Card', 'Miniatura'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const ITEM_KIND_LABELS: Record<ItemKind, string> = {
  Camisa: 'Camisas de futebol',
  Card: 'Cards esportivos',
  Miniatura: 'Miniaturas de carros',
};

export const ITEM_KIND_SHORT: Record<ItemKind, string> = {
  Camisa: 'Camisa',
  Card: 'Card',
  Miniatura: 'Miniatura',
};

export const CATEGORIAS = ['Clube', 'Seleção'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const UNIFORMES = ['Titular', 'Reserva', 'Terceiro'] as const;
export const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'Infantil'] as const;
export const ESCALAS = ['1:64', '1:43', '1:32', '1:24', '1:18', 'Outra'] as const;
export const EMBALAGENS = ['Lacrada', 'Na caixa', 'Solta'] as const;
export const ESTADOS = [
  'Lacrado ou com etiqueta',
  'Nova com etiqueta',
  'Excelente',
  'Muito boa',
  'Boa',
  'Regular',
] as const;
export const TIPOS_CAMISA = ['Torcedor', 'Jogador', 'Retrô'] as const;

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
  UNIFORME_MAX: 80,
  MARCA_MAX: 80,
  JOGADOR_MAX: 80,
  NUMERO_MAX: 40,
  TAMANHO_MAX: 40,
  TIPO_MAX: 80,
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
  col: ItemKind;
  nome: string;
  categoria: string;
  pais: string;
  temporada: string;
  uniforme: string;
  marca: string;
  jogador: string;
  numero: string;
  tamanho: string;
  estado: string;
  tipo: string;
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
  col: '' | ItemKind;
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
  col: '',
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

export type FieldControl = 'text' | 'number' | 'date' | 'textarea' | readonly string[];

export interface DynamicFieldDef {
  key: keyof CamisaFormData;
  label: string;
  required?: boolean;
  control: FieldControl;
  placeholder?: string;
  maxLength?: number;
}

const BASE_FIELDS: DynamicFieldDef[] = [
  { key: 'nome', label: 'Clube ou seleção', required: true, control: 'text', placeholder: 'Ex.: Brasil, Flamengo, Milan', maxLength: SCHEMA_LIMITS.NOME_MAX },
  { key: 'categoria', label: 'Categoria', control: CATEGORIAS },
  { key: 'pais', label: 'País', required: true, control: 'text', placeholder: 'Ex.: Brasil, Itália', maxLength: SCHEMA_LIMITS.PAIS_MAX },
  { key: 'temporada', label: 'Temporada', required: true, control: 'text', placeholder: 'Ex.: 2024/25 ou 1998', maxLength: SCHEMA_LIMITS.TEMPORADA_MAX },
  { key: 'uniforme', label: 'Uniforme', control: UNIFORMES },
  { key: 'marca', label: 'Fabricante', required: true, control: 'text', placeholder: 'Ex.: Adidas, Nike, Umbro', maxLength: SCHEMA_LIMITS.MARCA_MAX },
  { key: 'jogador', label: 'Jogador', control: 'text', placeholder: 'Opcional', maxLength: SCHEMA_LIMITS.JOGADOR_MAX },
  { key: 'numero', label: 'Número', control: 'number', placeholder: 'Ex.: 10', maxLength: SCHEMA_LIMITS.NUMERO_MAX },
  { key: 'tamanho', label: 'Tamanho', control: TAMANHOS },
  { key: 'estado', label: 'Conservação', control: ESTADOS },
  { key: 'tipo', label: 'Tipo de camisa', control: TIPOS_CAMISA },
  { key: 'ano', label: 'Ano de aquisição', control: 'number', placeholder: 'Ex.: 2024', maxLength: SCHEMA_LIMITS.ANO_MAX },
  { key: 'data', label: 'Data de aquisição', control: 'date', maxLength: SCHEMA_LIMITS.DATA_MAX },
  { key: 'pago', label: 'Valor pago (R$)', control: 'number', placeholder: '0,00' },
  { key: 'valor', label: 'Valor estimado (R$)', control: 'number', placeholder: '0,00' },
  { key: 'historia', label: 'História ou descrição', control: 'textarea', placeholder: 'Contexto, título, origem da peça…', maxLength: SCHEMA_LIMITS.HISTORIA_MAX },
  { key: 'obs', label: 'Observações particulares', control: 'textarea', placeholder: 'Etiqueta, assinatura, local da compra, detalhes…', maxLength: SCHEMA_LIMITS.OBS_MAX },
];

const OVERRIDES: Record<ItemKind, Partial<Record<keyof CamisaFormData, Partial<DynamicFieldDef> | false>>> = {
  Camisa: {},
  Card: {
    nome: { label: 'Jogador ou atleta', required: true, placeholder: 'Ex.: Pelé, Messi, Ayrton Senna' },
    categoria: false,
    pais: { label: 'País', required: false, placeholder: 'Ex.: Brasil, EUA' },
    temporada: { label: 'Ano ou temporada', required: true, placeholder: 'Ex.: 2023/24 ou 1998' },
    uniforme: { label: 'Coleção ou série', control: 'text', placeholder: 'Ex.: Panini Prizm, Topps Chrome', maxLength: SCHEMA_LIMITS.UNIFORME_MAX },
    marca: { label: 'Fabricante', required: true, placeholder: 'Ex.: Panini, Topps, Upper Deck' },
    jogador: { label: 'Time', placeholder: 'Ex.: Barcelona, Seleção Brasileira' },
    numero: { label: 'Número do card', control: 'text', placeholder: 'Ex.: 10 ou #45/199' },
    tamanho: { label: 'Graduação (PSA, BGS)', control: 'text', placeholder: 'Ex.: PSA 10, BGS 9.5', maxLength: SCHEMA_LIMITS.TAMANHO_MAX },
    tipo: { label: 'Variante ou autógrafo', control: 'text', placeholder: 'Ex.: Refractor, Autógrafo, Base', maxLength: SCHEMA_LIMITS.TIPO_MAX },
  },
  Miniatura: {
    nome: { label: 'Modelo do carro', required: true, placeholder: 'Ex.: Ferrari F40, Porsche 911 GT3' },
    categoria: false,
    pais: { label: 'País', required: false, placeholder: 'Ex.: Itália, Japão, Alemanha' },
    temporada: { label: 'Ano do modelo', required: false, placeholder: 'Ex.: 1987, 2024' },
    uniforme: { label: 'Série', control: 'text', placeholder: 'Ex.: Mainline, Car Culture, Boulevard', maxLength: SCHEMA_LIMITS.UNIFORME_MAX },
    marca: { label: 'Fabricante', required: true, placeholder: 'Ex.: Hot Wheels, Mini GT, Tomica' },
    jogador: { label: 'Marca do carro', placeholder: 'Ex.: Ferrari, Porsche, Nissan' },
    numero: { label: 'Número na série', control: 'text', placeholder: 'Ex.: 3/5 ou 124/250' },
    tamanho: { label: 'Escala', control: ESCALAS },
    tipo: { label: 'Embalagem', control: EMBALAGENS },
  },
};

export function getFieldsForKind(kind: ItemKind): DynamicFieldDef[] {
  const ov = OVERRIDES[kind] ?? {};
  const result: DynamicFieldDef[] = [];
  for (const field of BASE_FIELDS) {
    const patch = ov[field.key];
    if (patch === false) continue;
    result.push(patch ? { ...field, ...patch } : field);
  }
  return result;
}

export function normalizeItemKind(value: unknown): ItemKind {
  if (value === 'Card' || value === 'Miniatura' || value === 'Camisa') return value;
  return 'Camisa';
}

export const EXPORT_COLUMNS: Array<{ key: keyof Camisa; label: string }> = [
  { key: 'nome', label: 'Nome' },
  { key: 'categoria', label: 'Categoria' },
  { key: 'pais', label: 'País' },
  { key: 'temporada', label: 'Ano ou temporada' },
  { key: 'uniforme', label: 'Uniforme ou série' },
  { key: 'marca', label: 'Fabricante' },
  { key: 'jogador', label: 'Jogador / Time / Marca do carro' },
  { key: 'numero', label: 'Número' },
  { key: 'tamanho', label: 'Tamanho / Graduação / Escala' },
  { key: 'estado', label: 'Conservação' },
  { key: 'tipo', label: 'Tipo / Variante / Embalagem' },
  { key: 'ano', label: 'Ano de aquisição' },
  { key: 'data', label: 'Data de aquisição' },
  { key: 'pago', label: 'Valor pago (R$)' },
  { key: 'valor', label: 'Valor estimado (R$)' },
  { key: 'historia', label: 'História ou descrição' },
  { key: 'obs', label: 'Observações particulares' },
];
