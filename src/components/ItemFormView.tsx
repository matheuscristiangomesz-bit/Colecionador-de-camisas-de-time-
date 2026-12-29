import { ArrowLeft, Loader2, Upload, X } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { getFotoById, type PendingPhotoUpload } from '../lib/indexedDbStore';
import { clampNonNegativeInt, parseStickerTokens, safeImageSrc } from '../lib/format';
import {
  type AcervoItem,
  CATEGORY_LABELS,
  CATEGORY_SHORT_LABELS,
  ESTADOS_CONSERVACAO,
  type EstadioItem,
  ITEM_CATEGORIES,
  type ItemCategory,
  LIMITS,
  MODELOS_SUGESTAO,
  TAMANHOS_CAMISA,
} from '../types/acervo';

interface ItemFormViewProps {
  existing?: AcervoItem | null;
  presetCategory?: ItemCategory;
  allItems: AcervoItem[];
  onSave: (params: {
    draft: AcervoItem;
    newPhotos: PendingPhotoUpload[];
    removedFotoIds: string[];
    newTicketFile: File | null;
    removeTicketFoto: boolean;
  }) => Promise<void>;
  onCancel: () => void;
}

const INPUT_CLASS =
  'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#0c1528] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/60 focus:border-[#d9b45b] focus:outline-none';

export function ItemFormView({
  existing,
  presetCategory,
  allItems,
  onSave,
  onCancel,
}: ItemFormViewProps) {
  const [categoria, setCategoria] = useState<ItemCategory>(
    existing?.categoria ?? presetCategory ?? 'camisa',
  );

  // Common & category-specific fields
  const [nome, setNome] = useState(() =>
    existing && existing.categoria !== 'jogo' ? existing.nome : '',
  );
  const [temporada, setTemporada] = useState(() =>
    existing?.categoria === 'camisa' ? existing.temporada : '',
  );
  const [modelo, setModelo] = useState(() =>
    existing?.categoria === 'camisa' ? existing.modelo : 'Titular',
  );
  const [marca, setMarca] = useState(() =>
    existing?.categoria === 'camisa' || existing?.categoria === 'card' ? existing.marca : '',
  );
  const [jogador, setJogador] = useState(() =>
    existing?.categoria === 'camisa' ? existing.jogador : '',
  );
  const [numero, setNumero] = useState(() =>
    existing?.categoria === 'camisa' || existing?.categoria === 'card' ? existing.numero : '',
  );
  const [tamanho, setTamanho] = useState(() =>
    existing?.categoria === 'camisa' ? existing.tamanho || 'M' : 'M',
  );
  const [estado, setEstado] = useState(() =>
    existing?.categoria === 'camisa' || existing?.categoria === 'card'
      ? existing.estado || 'Excelente'
      : 'Excelente',
  );
  const [time, setTime] = useState(() =>
    existing?.categoria === 'card' || existing?.categoria === 'fotoJogador' ? existing.time : '',
  );
  const [colecao, setColecao] = useState(() =>
    existing?.categoria === 'card' ? existing.colecao : '',
  );
  const [ano, setAno] = useState(() =>
    existing?.categoria === 'card' || existing?.categoria === 'album' ? existing.ano : '',
  );
  const [competicao, setCompeticao] = useState(() =>
    existing?.categoria === 'album' || existing?.categoria === 'jogo' ? existing.competicao : '',
  );
  const [editora, setEditora] = useState(() =>
    existing?.categoria === 'album' ? existing.editora : '',
  );
  const [totalFigurinhas, setTotalFigurinhas] = useState<string>(() =>
    existing?.categoria === 'album' && existing.totalFigurinhas
      ? String(existing.totalFigurinhas)
      : '',
  );
  const [tenhoFigurinhas, setTenhoFigurinhas] = useState<string>(() =>
    existing?.categoria === 'album' && existing.tenhoFigurinhas
      ? String(existing.tenhoFigurinhas)
      : '',
  );
  const [faltam, setFaltam] = useState(() =>
    existing?.categoria === 'album' ? existing.faltam : '',
  );
  const [repetidas, setRepetidas] = useState(() =>
    existing?.categoria === 'album' ? existing.repetidas : '',
  );
  const [data, setData] = useState(() =>
    existing?.categoria === 'fotoJogador' || existing?.categoria === 'jogo' ? existing.data : '',
  );
  const [local, setLocal] = useState(() =>
    existing?.categoria === 'fotoJogador' ? existing.local : '',
  );
  const [times, setTimes] = useState(() =>
    existing?.categoria === 'jogo' ? existing.times : '',
  );
  const [placar, setPlacar] = useState(() =>
    existing?.categoria === 'jogo' ? existing.placar : '',
  );
  const [estadioNome, setEstadioNome] = useState(() =>
    existing?.categoria === 'jogo' ? existing.estadioNome : '',
  );
  const [comQuemFui, setComQuemFui] = useState(() =>
    existing?.categoria === 'jogo' ? existing.comQuemFui : '',
  );
  const [cidade, setCidade] = useState(() =>
    existing?.categoria === 'estadio' ? existing.cidade : '',
  );
  const [pais, setPais] = useState(() =>
    existing?.categoria === 'estadio' ? existing.pais : '',
  );
  const [textoLongo, setTextoLongo] = useState(() => {
    if (!existing) return '';
    if (existing.categoria === 'fotoJogador') return existing.historia;
    if (existing.categoria === 'jogo') return existing.lembrancas;
    return existing.observacoes;
  });

  // Photos state
  const [existingPhotos, setExistingPhotos] = useState<Array<{ id: string; src: string; label?: string }>>([]);
  const [removedFotoIds, setRemovedFotoIds] = useState<string[]>([]);
  const [frenteFile, setFrenteFile] = useState<File | null>(null);
  const [costasFile, setCostasFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [existingTicket, setExistingTicket] = useState<string | null>(null);
  const [newTicketFile, setNewTicketFile] = useState<File | null>(null);
  const [removeTicketFoto, setRemoveTicketFoto] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (existing?.fotoIds?.length) {
      Promise.all(existing.fotoIds.map((id) => getFotoById(id))).then((rows) => {
        if (!active) return;
        const loaded = rows
          .filter((r): r is NonNullable<typeof r> => Boolean(r && safeImageSrc(r.d)))
          .map((r) => ({ id: r.id, src: r.d, label: r.label }));
        setExistingPhotos(loaded);
      });
    }
    if (existing?.categoria === 'jogo' && existing.ingressoFotoId) {
      getFotoById(existing.ingressoFotoId).then((row) => {
        if (active && row && safeImageSrc(row.d)) {
          setExistingTicket(row.d);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [existing]);

  const newPhotosList = useMemo<PendingPhotoUpload[]>(() => {
    const list: PendingPhotoUpload[] = [];
    if (frenteFile) list.push({ file: frenteFile, label: 'frente' });
    if (costasFile) list.push({ file: costasFile, label: 'costas' });
    for (const file of extraFiles) {
      list.push({ file, label: categoria === 'jogo' ? 'dia' : undefined });
    }
    return list;
  }, [frenteFile, costasFile, extraFiles, categoria]);

  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = newPhotosList.map((p) => URL.createObjectURL(p.file));
    setNewPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [newPhotosList]);

  const [ticketPreview, setTicketPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!newTicketFile) {
      setTicketPreview(null);
      return;
    }
    const url = URL.createObjectURL(newTicketFile);
    setTicketPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [newTicketFile]);

  // Suggestions from existing records
  const stadiums = useMemo(
    () =>
      allItems
        .filter((i): i is EstadioItem => i.categoria === 'estadio')
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [allItems],
  );

  const albumPct = useMemo(() => {
    const tot = clampNonNegativeInt(totalFigurinhas);
    const have = clampNonNegativeInt(tenhoFigurinhas);
    if (tot <= 0) return 0;
    return Math.min(100, Math.round((have / tot) * 100));
  }, [totalFigurinhas, tenhoFigurinhas]);

  const faltamCount = useMemo(() => parseStickerTokens(faltam).length, [faltam]);
  const repetidasCount = useMemo(() => parseStickerTokens(repetidas).length, [repetidas]);

  const matchedStadium = useMemo(
    () =>
      estadioNome.trim()
        ? stadiums.find((s) => s.nome.trim().toLowerCase() === estadioNome.trim().toLowerCase())
        : undefined,
    [stadiums, estadioNome],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const common = {
      id: existing?.id ?? '',
      fav: existing?.fav ?? false,
      thumb: existing?.thumb ?? '',
      fotoIds: existing?.fotoIds ?? [],
      criado: existing?.criado ?? Date.now(),
      atualizado: Date.now(),
    };

    let draft: AcervoItem;

    if (categoria === 'camisa') {
      if (!nome.trim() || !temporada.trim() || !marca.trim()) {
        setError('Preencha Time ou seleção, Temporada e Marca.');
        return;
      }
      draft = {
        ...common,
        categoria: 'camisa',
        nome: nome.trim(),
        temporada: temporada.trim(),
        modelo: modelo.trim(),
        marca: marca.trim(),
        jogador: jogador.trim(),
        numero: numero.trim(),
        tamanho: tamanho.trim(),
        estado: estado.trim(),
        observacoes: textoLongo.trim(),
      };
    } else if (categoria === 'card') {
      if (!nome.trim() || !ano.trim() || !marca.trim()) {
        setError('Preencha Atleta, Ano e Fabricante.');
        return;
      }
      draft = {
        ...common,
        categoria: 'card',
        nome: nome.trim(),
        time: time.trim(),
        colecao: colecao.trim(),
        ano: ano.trim(),
        numero: numero.trim(),
        marca: marca.trim(),
        estado: estado.trim(),
        observacoes: textoLongo.trim(),
      };
    } else if (categoria === 'album') {
      if (!nome.trim() || !ano.trim()) {
        setError('Preencha Nome do álbum e Ano.');
        return;
      }
      draft = {
        ...common,
        categoria: 'album',
        nome: nome.trim(),
        competicao: competicao.trim(),
        ano: ano.trim(),
        editora: editora.trim(),
        totalFigurinhas: clampNonNegativeInt(totalFigurinhas),
        tenhoFigurinhas: clampNonNegativeInt(tenhoFigurinhas),
        faltam: faltam.trim(),
        repetidas: repetidas.trim(),
        observacoes: textoLongo.trim(),
      };
    } else if (categoria === 'fotoJogador') {
      if (!nome.trim()) {
        setError('Preencha o Nome do jogador.');
        return;
      }
      draft = {
        ...common,
        categoria: 'fotoJogador',
        nome: nome.trim(),
        time: time.trim(),
        data: data.trim(),
        local: local.trim(),
        historia: textoLongo.trim(),
      };
    } else if (categoria === 'jogo') {
      if (!times.trim()) {
        setError('Preencha os times do jogo (ex.: Brasil x Argentina).');
        return;
      }
      draft = {
        ...common,
        categoria: 'jogo',
        times: times.trim(),
        placar: placar.trim(),
        competicao: competicao.trim(),
        data: data.trim(),
        estadioId: matchedStadium?.id ?? '',
        estadioNome: estadioNome.trim(),
        comQuemFui: comQuemFui.trim(),
        lembrancas: textoLongo.trim(),
        ingressoFotoId: existing?.categoria === 'jogo' ? existing.ingressoFotoId : '',
      };
    } else {
      if (!nome.trim()) {
        setError('Preencha o Nome do estádio.');
        return;
      }
      draft = {
        ...common,
        categoria: 'estadio',
        nome: nome.trim(),
        cidade: cidade.trim(),
        pais: pais.trim(),
        observacoes: textoLongo.trim(),
      };
    }

    setSaving(true);
    try {
      await onSave({
        draft,
        newPhotos: newPhotosList,
        removedFotoIds,
        newTicketFile: categoria === 'jogo' ? newTicketFile : null,
        removeTicketFoto: categoria === 'jogo' ? removeTicketFoto : false,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o item.');
      setSaving(false);
    }
  };

  const visibleExistingPhotos = existingPhotos.filter((p) => !removedFotoIds.includes(p.id));

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#93a0bd] hover:text-[#d9b45b] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar</span>
        </button>
        <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">
          {existing ? `Editar ${CATEGORY_LABELS[categoria]}` : 'Cadastrar item'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#101b31] border border-[#233252] rounded-xl p-5 sm:p-8 space-y-6"
      >
        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-[#36161d] border border-[#7a2e3e] text-[#ffd7df] text-sm"
          >
            {error}
          </div>
        )}

        {/* Category selector (locked when editing an existing item) */}
        {!existing && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#93a0bd]">Categoria</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ITEM_CATEGORIES.map((cat) => {
                const active = categoria === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCategoria(cat);
                      setError(null);
                    }}
                    className={`px-3 py-2.5 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#d9b45b] border-[#d9b45b] text-[#08101f]'
                        : 'bg-[#0c1528] border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8]'
                    }`}
                  >
                    {CATEGORY_SHORT_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1. CAMISA FORM */}
        {categoria === 'camisa' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#233252] pt-5">
            <label className="text-xs font-medium text-[#93a0bd]">
              Time ou seleção *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Brasil, Flamengo"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Temporada *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={temporada}
                onChange={(e) => setTemporada(e.target.value)}
                placeholder="Ex.: 2024/25 ou 1998"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Modelo
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                list="list-modelo-camisa"
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                placeholder="Titular, Reserva, Retrô…"
                className={INPUT_CLASS}
              />
              <datalist id="list-modelo-camisa">
                {MODELOS_SUGESTAO.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Marca *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                placeholder="Ex.: Nike, Adidas, Umbro"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Jogador
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={jogador}
                onChange={(e) => setJogador(e.target.value)}
                placeholder="Opcional"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Número
              <input
                type="text"
                inputMode="numeric"
                maxLength={LIMITS.SHORT_MAX}
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="Ex.: 10"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Tamanho
              <select
                value={tamanho}
                onChange={(e) => setTamanho(e.target.value)}
                className={INPUT_CLASS}
              >
                {TAMANHOS_CAMISA.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#93a0bd] sm:col-span-2">
              Conservação
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className={INPUT_CLASS}
              >
                {ESTADOS_CONSERVACAO.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* 2. CARD FORM */}
        {categoria === 'card' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#233252] pt-5">
            <label className="text-xs font-medium text-[#93a0bd]">
              Atleta *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Pelé, Messi"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Time
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="Ex.: Santos, Barcelona"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Coleção
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={colecao}
                onChange={(e) => setColecao(e.target.value)}
                placeholder="Ex.: Prizm, Topps Chrome"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Ano *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={ano}
                onChange={(e) => setAno(e.target.value)}
                placeholder="Ex.: 2024"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Número
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="Ex.: #10 ou 45/199"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Fabricante *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                placeholder="Ex.: Panini, Topps"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd] sm:col-span-2 lg:col-span-3">
              Conservação
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className={INPUT_CLASS}
              >
                {ESTADOS_CONSERVACAO.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* 3. ÁLBUM DE FIGURINHAS FORM */}
        {categoria === 'album' && (
          <div className="space-y-4 border-t border-[#233252] pt-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-medium text-[#93a0bd] sm:col-span-2">
                Nome *
                <input
                  type="text"
                  required
                  maxLength={LIMITS.SHORT_MAX}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Copa do Mundo 2022"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Ano *
                <input
                  type="text"
                  required
                  maxLength={LIMITS.SHORT_MAX}
                  value={ano}
                  onChange={(e) => setAno(e.target.value)}
                  placeholder="Ex.: 2022"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Competição
                <input
                  type="text"
                  maxLength={LIMITS.SHORT_MAX}
                  value={competicao}
                  onChange={(e) => setCompeticao(e.target.value)}
                  placeholder="Ex.: Copa do Mundo, Brasileirão"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Editora
                <input
                  type="text"
                  maxLength={LIMITS.SHORT_MAX}
                  value={editora}
                  onChange={(e) => setEditora(e.target.value)}
                  placeholder="Ex.: Panini, Abril"
                  className={INPUT_CLASS}
                />
              </label>
              <div className="hidden lg:block" />
              <label className="text-xs font-medium text-[#93a0bd]">
                Total de figurinhas
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={totalFigurinhas}
                  onChange={(e) => setTotalFigurinhas(e.target.value)}
                  placeholder="Ex.: 670"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Quantas tenho
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={tenhoFigurinhas}
                  onChange={(e) => setTenhoFigurinhas(e.target.value)}
                  placeholder="Ex.: 512"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <div className="flex flex-col justify-end pb-1">
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="text-[#93a0bd]">Progresso</span>
                  <span className="font-semibold text-[#d9b45b] tabular-nums">{albumPct}%</span>
                </div>
                <div className="h-2.5 bg-[#08101f] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#d9b45b] rounded-sm transition-all duration-200"
                    style={{ width: `${albumPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-[#93a0bd]">
                Lista das que faltam ({faltamCount})
                <textarea
                  rows={3}
                  maxLength={LIMITS.STICKERS_LIST_MAX}
                  value={faltam}
                  onChange={(e) => setFaltam(e.target.value)}
                  placeholder="Separe por vírgula ou espaço: 12, 45, 108, BRA10…"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Lista das repetidas ({repetidasCount})
                <textarea
                  rows={3}
                  maxLength={LIMITS.STICKERS_LIST_MAX}
                  value={repetidas}
                  onChange={(e) => setRepetidas(e.target.value)}
                  placeholder="Separe por vírgula ou espaço: 4, 22, 22, ARG5…"
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>
          </div>
        )}

        {/* 4. FOTO COM JOGADOR FORM */}
        {categoria === 'fotoJogador' && (
          <div className="grid gap-4 sm:grid-cols-2 border-t border-[#233252] pt-5">
            <label className="text-xs font-medium text-[#93a0bd]">
              Nome do jogador *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Zico, Kaká, Marta"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Time
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="Ex.: Flamengo, Seleção Brasileira"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Data
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Local
              <input
                type="text"
                maxLength={LIMITS.MEDIUM_MAX}
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                placeholder="Ex.: Maracanã, hotel, aeroporto"
                className={INPUT_CLASS}
              />
            </label>
          </div>
        )}

        {/* 5. JOGO FORM */}
        {categoria === 'jogo' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#233252] pt-5">
            <label className="text-xs font-medium text-[#93a0bd] sm:col-span-2">
              Times *
              <input
                type="text"
                required
                maxLength={LIMITS.MEDIUM_MAX}
                value={times}
                onChange={(e) => setTimes(e.target.value)}
                placeholder="Ex.: Flamengo x Palmeiras"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Placar
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={placar}
                onChange={(e) => setPlacar(e.target.value)}
                placeholder="Ex.: 2 x 1"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Competição
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={competicao}
                onChange={(e) => setCompeticao(e.target.value)}
                placeholder="Ex.: Brasileirão, Libertadores"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Data
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Com quem fui
              <input
                type="text"
                maxLength={LIMITS.MEDIUM_MAX}
                value={comQuemFui}
                onChange={(e) => setComQuemFui(e.target.value)}
                placeholder="Ex.: Pai, amigos…"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd] sm:col-span-2 lg:col-span-3">
              Estádio
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                list="list-estadios"
                value={estadioNome}
                onChange={(e) => setEstadioNome(e.target.value)}
                placeholder="Digite ou escolha um estádio já cadastrado"
                className={INPUT_CLASS}
              />
              <datalist id="list-estadios">
                {stadiums.map((s) => (
                  <option key={s.id} value={s.nome} />
                ))}
              </datalist>
              {estadioNome.trim() && (
                <span className="block mt-1 text-[11px] text-[#d9b45b]">
                  {matchedStadium
                    ? `Ligado automaticamente ao estádio já cadastrado "${matchedStadium.nome}".`
                    : `Novo estádio "${estadioNome.trim()}" será criado automaticamente em Estádios visitados.`}
                </span>
              )}
            </label>
          </div>
        )}

        {/* 6. ESTÁDIO FORM */}
        {categoria === 'estadio' && (
          <div className="grid gap-4 sm:grid-cols-3 border-t border-[#233252] pt-5">
            <label className="text-xs font-medium text-[#93a0bd] sm:col-span-3 lg:col-span-1">
              Nome *
              <input
                type="text"
                required
                maxLength={LIMITS.SHORT_MAX}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Maracanã"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              Cidade
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                placeholder="Ex.: Rio de Janeiro"
                className={INPUT_CLASS}
              />
            </label>
            <label className="text-xs font-medium text-[#93a0bd]">
              País
              <input
                type="text"
                maxLength={LIMITS.SHORT_MAX}
                value={pais}
                onChange={(e) => setPais(e.target.value)}
                placeholder="Ex.: Brasil"
                className={INPUT_CLASS}
              />
            </label>
          </div>
        )}

        {/* Long text field */}
        <label className="block text-xs font-medium text-[#93a0bd]">
          {categoria === 'fotoJogador'
            ? 'História daquele momento'
            : categoria === 'jogo'
              ? 'Lembranças'
              : 'Observações'}
          <textarea
            rows={3}
            maxLength={LIMITS.LONG_MAX}
            value={textoLongo}
            onChange={(e) => setTextoLongo(e.target.value)}
            placeholder={
              categoria === 'fotoJogador'
                ? 'Como conseguiu a foto, o que ele falou, o clima do dia…'
                : categoria === 'jogo'
                  ? 'Gols, atmosfera, bastidores inesquecíveis…'
                  : 'Detalhes e anotações sobre este item…'
            }
            className={INPUT_CLASS}
          />
        </label>

        {/* Photos section */}
        <div className="border-t border-[#233252] pt-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#eef1f8]">
            <Upload className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            <span>
              Fotos (até {LIMITS.MAX_PHOTOS_PER_ITEM} fotos por item)
            </span>
          </div>

          {categoria === 'camisa' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-xs font-medium text-[#93a0bd]">
                Foto da frente
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFrenteFile(e.target.files?.[0] ?? null)}
                  className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Foto das costas
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCostasFile(e.target.files?.[0] ?? null)}
                  className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
                />
              </label>
              <label className="text-xs font-medium text-[#93a0bd]">
                Outras fotos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
                  className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
                />
              </label>
            </div>
          )}

          {categoria === 'jogo' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#93a0bd] block">
                  Foto do ingresso
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      setNewTicketFile(e.target.files?.[0] ?? null);
                      setRemoveTicketFoto(false);
                    }}
                    className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
                  />
                </label>
                {(ticketPreview || (existingTicket && !removeTicketFoto)) && (
                  <div className="relative inline-block w-24 h-20 rounded-md overflow-hidden border border-[#d9b45b]/60 bg-[#050a15]">
                    <img
                      src={ticketPreview ?? existingTicket ?? ''}
                      alt="Prévia do ingresso"
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      aria-label="Remover foto do ingresso"
                      onClick={() => {
                        setNewTicketFile(null);
                        setRemoveTicketFoto(true);
                      }}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#08101f]/90 text-[#eef1f8] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <label className="text-xs font-medium text-[#93a0bd] block">
                Fotos do dia
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
                  className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
                />
              </label>
            </div>
          )}

          {categoria !== 'camisa' && categoria !== 'jogo' && (
            <label className="text-xs font-medium text-[#93a0bd] block">
              Selecionar fotos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
                className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
              />
            </label>
          )}

          {/* Existing photos with remove option */}
          {visibleExistingPhotos.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] text-[#93a0bd]">Fotos salvas</span>
              <div className="flex flex-wrap gap-2.5">
                {visibleExistingPhotos.map((p, idx) => (
                  <div
                    key={p.id}
                    className="relative w-16 h-20 rounded-md overflow-hidden border border-[#233252] bg-[#050a15]"
                  >
                    <img
                      src={p.src}
                      alt={`Foto salva ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      aria-label={`Remover foto ${idx + 1}`}
                      onClick={() => setRemovedFotoIds((prev) => [...prev, p.id])}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#08101f]/90 text-[#eef1f8] flex items-center justify-center hover:bg-[#7a2e3e] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Newly selected photos preview */}
          {newPreviews.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] text-[#d9b45b]">Novas fotos a adicionar</span>
              <div className="flex flex-wrap gap-2.5">
                {newPreviews.map((url, idx) => (
                  <div
                    key={url}
                    className="w-16 h-20 rounded-md overflow-hidden border border-[#d9b45b]/60 bg-[#050a15]"
                  >
                    <img
                      src={url}
                      alt={`Nova foto ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md hover:bg-[#e6c675] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{saving ? 'Salvando…' : 'Salvar'}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="px-5 py-2.5 text-sm font-medium rounded-md border border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8] transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
