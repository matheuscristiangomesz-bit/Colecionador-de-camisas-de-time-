import { ArrowLeft, Loader2, Upload } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  type Camisa,
  type CamisaFormData,
  CATEGORIAS,
  ESTADOS,
  SCHEMA_LIMITS,
  TAMANHOS,
  TIPOS,
  UNIFORMES,
} from '../types/collection';

interface JerseyFormViewProps {
  existing?: Camisa | null;
  allItems: Camisa[];
  onSave: (form: CamisaFormData, files: File[], replacePhotos: boolean) => Promise<void>;
  onCancel: () => void;
}

const DEFAULT_FORM: CamisaFormData = {
  nome: '',
  categoria: 'Clube',
  pais: '',
  temporada: '',
  uniforme: 'Titular',
  marca: '',
  jogador: '',
  numero: '',
  tamanho: 'M',
  estado: 'Nova com etiqueta',
  tipo: 'Torcedor',
  ano: '',
  data: '',
  pago: 0,
  valor: 0,
  historia: '',
  obs: '',
};

const INPUT_CLASS =
  'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#0c1528] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/60 focus:border-[#d9b45b] focus:outline-none';

export function JerseyFormView({ existing, allItems, onSave, onCancel }: JerseyFormViewProps) {
  const [form, setForm] = useState<CamisaFormData>(() =>
    existing
      ? {
          nome: existing.nome,
          categoria: existing.categoria,
          pais: existing.pais,
          temporada: existing.temporada,
          uniforme: existing.uniforme,
          marca: existing.marca,
          jogador: existing.jogador,
          numero: existing.numero,
          tamanho: existing.tamanho,
          estado: existing.estado,
          tipo: existing.tipo,
          ano: existing.ano,
          data: existing.data,
          pago: existing.pago,
          valor: existing.valor,
          historia: existing.historia,
          obs: existing.obs,
        }
      : DEFAULT_FORM,
  );
  const [frenteFile, setFrenteFile] = useState<File | null>(null);
  const [costasFile, setCostasFile] = useState<File | null>(null);
  const [extrasFiles, setExtrasFiles] = useState<File[]>([]);
  const [replacePhotos, setReplacePhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Local preview URLs for newly chosen files
  const selectedFiles = useMemo(() => {
    const list: File[] = [];
    if (frenteFile) list.push(frenteFile);
    if (costasFile) list.push(costasFile);
    if (extrasFiles.length) list.push(...extrasFiles);
    return list;
  }, [frenteFile, costasFile, extrasFiles]);

  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [selectedFiles]);

  // Suggestions from existing collection
  const suggestions = useMemo(() => {
    const unique = (getter: (c: Camisa) => string) =>
      Array.from(new Set(allItems.map(getter).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      );
    return {
      nome: unique((c) => c.nome),
      pais: unique((c) => c.pais),
      temporada: unique((c) => c.temporada),
      marca: unique((c) => c.marca),
      jogador: unique((c) => c.jogador),
    };
  }, [allItems]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (
      !form.nome.trim() ||
      !form.pais.trim() ||
      !form.temporada.trim() ||
      !form.marca.trim()
    ) {
      setFormError('Preencha os campos obrigatórios marcados com *.');
      return;
    }

    setSaving(true);
    try {
      await onSave(form, selectedFiles, replacePhotos);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível salvar a camisa.');
      setSaving(false);
    }
  };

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
          {existing ? 'Editar camisa' : 'Cadastrar camisa'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#101b31] border border-[#233252] rounded-xl p-6 sm:p-8 space-y-6"
      >
        {formError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-[#36161d] border border-[#7a2e3e] text-[#ffd7df] text-sm"
          >
            {formError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-medium text-[#93a0bd]">
            Clube ou seleção *
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.NOME_MAX}
              list="list-nome"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex.: Brasil, Flamengo, Milan"
              className={INPUT_CLASS}
            />
            <datalist id="list-nome">
              {suggestions.nome.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Categoria
            <select
              value={form.categoria}
              onChange={(e) =>
                setForm({ ...form, categoria: e.target.value as CamisaFormData['categoria'] })
              }
              className={INPUT_CLASS}
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            País *
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.PAIS_MAX}
              list="list-pais"
              value={form.pais}
              onChange={(e) => setForm({ ...form, pais: e.target.value })}
              placeholder="Ex.: Brasil, Itália"
              className={INPUT_CLASS}
            />
            <datalist id="list-pais">
              {suggestions.pais.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Temporada *
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.TEMPORADA_MAX}
              list="list-temporada"
              value={form.temporada}
              onChange={(e) => setForm({ ...form, temporada: e.target.value })}
              placeholder="Ex.: 2024/25 ou 1998"
              className={INPUT_CLASS}
            />
            <datalist id="list-temporada">
              {suggestions.temporada.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Uniforme
            <select
              value={form.uniforme}
              onChange={(e) =>
                setForm({ ...form, uniforme: e.target.value as CamisaFormData['uniforme'] })
              }
              className={INPUT_CLASS}
            >
              {UNIFORMES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Fabricante *
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.MARCA_MAX}
              list="list-marca"
              value={form.marca}
              onChange={(e) => setForm({ ...form, marca: e.target.value })}
              placeholder="Ex.: Adidas, Nike, Umbro"
              className={INPUT_CLASS}
            />
            <datalist id="list-marca">
              {suggestions.marca.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Jogador
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.JOGADOR_MAX}
              list="list-jogador"
              value={form.jogador}
              onChange={(e) => setForm({ ...form, jogador: e.target.value })}
              placeholder="Opcional"
              className={INPUT_CLASS}
            />
            <datalist id="list-jogador">
              {suggestions.jogador.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Número
            <input
              type="text"
              inputMode="numeric"
              maxLength={SCHEMA_LIMITS.NUMERO_MAX}
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
              placeholder="Ex.: 10"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Tamanho
            <select
              value={form.tamanho}
              onChange={(e) =>
                setForm({ ...form, tamanho: e.target.value as CamisaFormData['tamanho'] })
              }
              className={INPUT_CLASS}
            >
              {TAMANHOS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Conservação
            <select
              value={form.estado}
              onChange={(e) =>
                setForm({ ...form, estado: e.target.value as CamisaFormData['estado'] })
              }
              className={INPUT_CLASS}
            >
              {ESTADOS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Tipo de camisa
            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value as CamisaFormData['tipo'] })}
              className={INPUT_CLASS}
            >
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Ano de aquisição
            <input
              type="text"
              inputMode="numeric"
              maxLength={SCHEMA_LIMITS.ANO_MAX}
              value={form.ano}
              onChange={(e) => setForm({ ...form, ano: e.target.value })}
              placeholder="Ex.: 2024"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Data de aquisição
            <input
              type="date"
              maxLength={SCHEMA_LIMITS.DATA_MAX}
              value={form.data}
              onChange={(e) => setForm({ ...form, data: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Valor pago (R$)
            <input
              type="number"
              min="0"
              step="any"
              value={form.pago || ''}
              onChange={(e) => setForm({ ...form, pago: Number(e.target.value) || 0 })}
              placeholder="0,00"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Valor estimado (R$)
            <input
              type="number"
              min="0"
              step="any"
              value={form.valor || ''}
              onChange={(e) => setForm({ ...form, valor: Number(e.target.value) || 0 })}
              placeholder="0,00"
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-[#93a0bd]">
            História ou descrição
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.HISTORIA_MAX}
              value={form.historia}
              onChange={(e) => setForm({ ...form, historia: e.target.value })}
              placeholder="Contexto do título, jogo marcante, origem da peça…"
              className={INPUT_CLASS}
            />
          </label>

          <label className="text-xs font-medium text-[#93a0bd]">
            Observações particulares
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.OBS_MAX}
              value={form.obs}
              onChange={(e) => setForm({ ...form, obs: e.target.value })}
              placeholder="Etiqueta, assinatura, local da compra, detalhes de costura…"
              className={INPUT_CLASS}
            />
          </label>
        </div>

        <div className="border-t border-[#233252] pt-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#eef1f8]">
            <Upload className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            <span>Fotos da camisa (máximo de {SCHEMA_LIMITS.FOTO_IDS_MAX} fotos por peça)</span>
          </div>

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
                onChange={(e) => setExtrasFiles(Array.from(e.target.files ?? []))}
                className="w-full mt-1.5 text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
              />
            </label>
          </div>

          {previews.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {previews.map((url, idx) => (
                <div
                  key={url}
                  className="w-16 h-20 rounded-md overflow-hidden border border-[#233252] bg-[#050a15]"
                >
                  <img
                    src={url}
                    alt={`Prévia ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </div>
              ))}
            </div>
          )}

          {existing && (
            <label className="inline-flex items-center gap-2 text-sm text-[#b8c2d9] cursor-pointer">
              <input
                type="checkbox"
                checked={replacePhotos}
                onChange={(e) => setReplacePhotos(e.target.checked)}
                className="w-4 h-4 accent-[#d9b45b] rounded"
              />
              <span>Substituir as fotos atuais pelas selecionadas</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md hover:bg-[#e6c675] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{saving ? 'Salvando…' : 'Salvar camisa'}</span>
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
