import { ArrowLeft, Diamond, Pencil, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getFotoById } from '../lib/firestoreService';
import { brl, formatDateBR, safeImageSrc } from '../lib/format';
import type { Camisa } from '../types/collection';
import { JerseyPlaceholder } from './JerseyCard';

interface JerseyDetailViewProps {
  userId: string;
  camisa: Camisa;
  onToggleFlag: (flag: 'fav' | 'rara') => Promise<void>;
  onDelete: () => Promise<void>;
  onEdit: () => void;
  onBack: () => void;
}

export function JerseyDetailView({
  userId,
  camisa,
  onToggleFlag,
  onDelete,
  onEdit,
  onBack,
}: JerseyDetailViewProps) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const thumb = safeImageSrc(camisa.thumb);
    setPhotos(thumb ? [thumb] : []);
    setActiveIndex(0);
    setConfirmDelete(false);

    if (!camisa.fotoIds?.length) return;

    setLoadingPhotos(true);
    Promise.all(camisa.fotoIds.map((id) => getFotoById(userId, id)))
      .then((results) => {
        if (!active) return;
        const valid = results
          .map((r) => safeImageSrc(r?.d))
          .filter((s): s is string => Boolean(s));
        if (valid.length > 0) {
          setPhotos(valid);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        // Fallback thumbnail remains displayed if a photo fails to load
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });

    return () => {
      active = false;
    };
  }, [userId, camisa.id, camisa.thumb, camisa.fotoIds]);

  const activePhoto = photos[activeIndex] ?? safeImageSrc(camisa.thumb);

  const handleDeleteClick = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    try {
      await onDelete();
    } finally {
      setBusy(false);
    }
  };

  const specs: Array<{ label: string; value: string }> = [
    { label: 'Categoria', value: camisa.categoria || '—' },
    { label: 'País', value: camisa.pais || '—' },
    { label: 'Temporada', value: camisa.temporada || '—' },
    { label: 'Uniforme', value: camisa.uniforme || '—' },
    { label: 'Fabricante', value: camisa.marca || '—' },
    { label: 'Jogador', value: camisa.jogador || '—' },
    { label: 'Número', value: camisa.numero || '—' },
    { label: 'Tamanho', value: camisa.tamanho || '—' },
    { label: 'Conservação', value: camisa.estado || '—' },
    { label: 'Tipo de camisa', value: camisa.tipo || '—' },
    { label: 'Ano de aquisição', value: camisa.ano || '—' },
    { label: 'Data de aquisição', value: formatDateBR(camisa.data) },
    { label: 'Valor pago', value: brl(camisa.pago) },
    { label: 'Valor estimado', value: brl(camisa.valor) },
  ];

  const diff = (Number(camisa.valor) || 0) - (Number(camisa.pago) || 0);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#93a0bd] hover:text-[#d9b45b] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar para a coleção</span>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#eef1f8]">
            {camisa.nome} <span className="text-[#d9b45b] tabular-nums">{camisa.temporada}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onToggleFlag('fav')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                camisa.fav
                  ? 'bg-[#d9b45b]/15 border-[#d9b45b] text-[#d9b45b]'
                  : 'bg-[#101b31] border-[#233252] text-[#eef1f8] hover:border-[#d9b45b]'
              }`}
            >
              <Star
                className={`w-4 h-4 ${camisa.fav ? 'fill-[#d9b45b]' : ''}`}
                aria-hidden="true"
              />
              <span>{camisa.fav ? 'Favorita' : 'Favoritar'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void onToggleFlag('rara')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                camisa.rara
                  ? 'bg-[#d9b45b]/15 border-[#d9b45b] text-[#d9b45b]'
                  : 'bg-[#101b31] border-[#233252] text-[#eef1f8] hover:border-[#d9b45b]'
              }`}
            >
              <Diamond
                className={`w-4 h-4 ${camisa.rara ? 'fill-[#d9b45b]' : ''}`}
                aria-hidden="true"
              />
              <span>{camisa.rara ? 'Rara' : 'Marcar como rara'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-md bg-[#101b31] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Editar</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDeleteClick()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                confirmDelete
                  ? 'bg-[#7a2e3e] border-[#d05b73] text-white'
                  : 'bg-[#101b31] border-[#233252] text-[#e7a6b2] hover:border-[#d05b73]'
              }`}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>{confirmDelete ? 'Confirmar exclusão' : 'Excluir'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main split */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Photo Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="aspect-[4/5] w-full bg-[#050a15] border border-[#233252] rounded-xl overflow-hidden flex items-center justify-center">
            {activePhoto ? (
              <img
                src={activePhoto}
                alt={`Foto da camisa ${camisa.nome} ${camisa.temporada}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-[#050a15]"
              />
            ) : (
              <JerseyPlaceholder numero={camisa.numero} className="w-full h-full" />
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {photos.map((src, idx) => (
                <button
                  key={`${idx}-${src.slice(-16)}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ver foto ${idx + 1}`}
                  className={`w-16 h-20 rounded-md overflow-hidden border bg-[#050a15] cursor-pointer transition-colors ${
                    idx === activeIndex
                      ? 'border-[#d9b45b]'
                      : 'border-[#233252] hover:border-[#93a0bd]'
                  }`}
                >
                  <img
                    src={src}
                    alt={`Miniatura ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}

          {loadingPhotos && (
            <p className="text-xs text-[#93a0bd]">Carregando fotos em alta resolução…</p>
          )}
        </div>

        {/* Specifications & Story */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#101b31] border border-[#233252] rounded-xl p-6">
            <h2 className="text-xl font-bold text-[#eef1f8] mb-4">Ficha técnica</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
              {specs.map((row) => (
                <div
                  key={row.label}
                  className="flex items-baseline justify-between gap-4 border-b border-[#233252]/60 pb-2"
                >
                  <dt className="text-[#93a0bd] shrink-0">{row.label}</dt>
                  <dd className="text-[#eef1f8] font-medium text-right tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
            {camisa.pago > 0 && (
              <p className="text-xs text-[#93a0bd] mt-4 tabular-nums">
                Diferença estimada:{' '}
                <span className={diff >= 0 ? 'text-[#d9b45b] font-semibold' : 'text-[#e7a6b2] font-semibold'}>
                  {diff >= 0 ? '+' : ''}
                  {brl(diff)}
                </span>
              </p>
            )}
          </div>

          <div className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-2">
            <h2 className="text-xl font-bold text-[#eef1f8]">História</h2>
            <p className="text-sm text-[#b8c2d9] leading-relaxed whitespace-pre-wrap">
              {camisa.historia || '—'}
            </p>
          </div>

          <div className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-2">
            <h2 className="text-xl font-bold text-[#eef1f8]">Observações particulares</h2>
            <p className="text-sm text-[#b8c2d9] leading-relaxed whitespace-pre-wrap">
              {camisa.obs || '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
