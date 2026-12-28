import { ArrowLeft, Loader2, Upload } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  type Camisa,
  type CamisaFormData,
  getFieldsForKind,
  ITEM_KIND_LABELS,
  ITEM_KINDS,
  type ItemKind,
  normalizeItemKind,
  SCHEMA_LIMITS,
} from '../types/collection';

interface JerseyFormViewProps {
  existing?: Camisa | null;
  allItems: Camisa[];
  onSave: (form: CamisaFormData, files: File[], replacePhotos: boolean) => Promise<void>;
  onCancel: () => void;
}

function defaultFormForKind(kind: ItemKind, base?: Partial<CamisaFormData>): CamisaFormData {
  const fields = getFieldsForKind(kind);
  const next: CamisaFormData = {
    col: kind,
    nome: base?.nome ?? '',
    categoria: base?.categoria ?? 'Clube',
    pais: base?.pais ?? '',
    temporada: base?.temporada ?? '',
    uniforme: base?.uniforme ?? '',
    marca: base?.marca ?? '',
    jogador: base?.jogador ?? '',
    numero: base?.numero ?? '',
    tamanho: base?.tamanho ?? '',
    estado: base?.estado ?? 'Lacrado ou com etiqueta',
    tipo: base?.tipo ?? '',
    ano: base?.ano ?? '',
    data: base?.data ?? '',
    pago: base?.pago ?? 0,
    valor: base?.valor ?? 0,
    historia: base?.historia ?? '',
    obs: base?.obs ?? '',
  };

  for (const field of fields) {
    if (Array.isArray(field.control)) {
      const current = String(next[field.key] ?? '');
      if (!field.control.includes(current)) {
        (next[field.key] as string) = field.control[0];
      }
    }
  }
  return next;
}

const INPUT_CLASS =
  'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#0c1528] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/60 focus:border-[#d9b45b] focus:outline-none';

export function JerseyFormView({ existing, allItems, onSave, onCancel }: JerseyFormViewProps) {
  const [form, setForm] = useState<CamisaFormData>(() => {
    if (existing) {
      const kind = normalizeItemKind(existing.col);
      return defaultFormForKind(kind, {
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
      });
    }
    return defaultFormForKind('Camisa');
  });

  const [frenteFile, setFrenteFile] = useState<File | null>(null);
  const [costasFile, setCostasFile] = useState<File | null>(null);
  const [extrasFiles, setExtrasFiles] = useState<File[]>([]);
  const [replacePhotos, setReplacePhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fields = useMemo(() => getFieldsForKind(form.col), [form.col]);
  const regularFields = useMemo(
    () => fields.filter((f) => f.control !== 'textarea'),
    [fields],
  );
  const textareaFields = useMemo(
    () => fields.filter((f) => f.control === 'textarea'),
    [fields],
  );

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

  const suggestions = useMemo(() => {
    const sameKind = allItems.filter((i) => normalizeItemKind(i.col) === form.col);
    const pool = sameKind.length > 0 ? sameKind : allItems;
    const map: Record<string, string[]> = {};
    for (const f of fields) {
      if (f.control === 'text') {
        map[f.key] = Array.from(
          new Set(pool.map((i) => String(i[f.key] ?? '').trim()).filter(Boolean)),
        ).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      }
    }
    return map;
  }, [allItems, form.col, fields]);

  const handleKindChange = (nextKind: ItemKind) => {
    setForm((prev) =>
      defaultFormForKind(nextKind, {
        ...prev,
        uniforme: '',
        tamanho: '',
        tipo: '',
      }),
    );
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    for (const f of fields) {
      if (f.required && !String(form[f.key] ?? '').trim()) {
        setFormError('Preencha os campos obrigatórios marcados com *.');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(form, selectedFiles, replacePhotos);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível salvar o item.');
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
          {existing ? 'Editar item' : 'Cadastrar item'}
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

        {/* Item type selector */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#93a0bd]">Tipo de item</span>
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Tipo de item"
          >
            {ITEM_KINDS.map((kind) => {
              const active = form.col === kind;
              return (
                <button
                  key={kind}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleKindChange(kind)}
                  className={`px-4 py-2.5 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#d9b45b] border-[#d9b45b] text-[#08101f]'
                      : 'bg-[#0c1528] border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8]'
                  }`}
                >
                  {ITEM_KIND_LABELS[kind]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic fields grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#233252] pt-5">
          {regularFields.map((field) => {
            const labelText = field.required ? `${field.label} *` : field.label;

            if (Array.isArray(field.control)) {
              const options = [...field.control];
              const currentValue = String(form[field.key] ?? '');
              if (currentValue && !options.includes(currentValue)) {
                options.unshift(currentValue);
              }
              return (
                <label key={field.key} className="text-xs font-medium text-[#93a0bd]">
                  {labelText}
                  <select
                    value={currentValue}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className={INPUT_CLASS}
                  >
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              );
            }

            if (field.key === 'pago' || field.key === 'valor') {
              return (
                <label key={field.key} className="text-xs font-medium text-[#93a0bd]">
                  {labelText}
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form[field.key] || ''}
                    onChange={(e) =>
                      setForm({ ...form, [field.key]: Number(e.target.value) || 0 })
                    }
                    placeholder={field.placeholder ?? '0,00'}
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </label>
              );
            }

            if (field.control === 'date') {
              return (
                <label key={field.key} className="text-xs font-medium text-[#93a0bd]">
                  {labelText}
                  <input
                    type="date"
                    maxLength={field.maxLength ?? SCHEMA_LIMITS.DATA_MAX}
                    value={String(form[field.key] ?? '')}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </label>
              );
            }

            const listId = `list-${form.col}-${field.key}`;
            const opts = suggestions[field.key] ?? [];
            const isNumeric = field.control === 'number';

            return (
              <label key={field.key} className="text-xs font-medium text-[#93a0bd]">
                {labelText}
                <input
                  type={isNumeric ? 'number' : 'text'}
                  required={field.required}
                  min={isNumeric ? '0' : undefined}
                  step={isNumeric ? 'any' : undefined}
                  maxLength={isNumeric ? undefined : field.maxLength ?? 80}
                  list={opts.length > 0 && !isNumeric ? listId : undefined}
                  value={String(form[field.key] ?? '')}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className={`${INPUT_CLASS} ${isNumeric ? 'tabular-nums' : ''}`}
                />
                {opts.length > 0 && !isNumeric && (
                  <datalist id={listId}>
                    {opts.map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                )}
              </label>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {textareaFields.map((field) => (
            <label key={field.key} className="text-xs font-medium text-[#93a0bd]">
              {field.label}
              <textarea
                rows={3}
                maxLength={field.maxLength ?? 3000}
                value={String(form[field.key] ?? '')}
                onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className={INPUT_CLASS}
              />
            </label>
          ))}
        </div>

        <div className="border-t border-[#233252] pt-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#eef1f8]">
            <Upload className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            <span>Fotos do item (máximo de {SCHEMA_LIMITS.FOTO_IDS_MAX} fotos por peça)</span>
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
              Foto do verso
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
            <span>{saving ? 'Salvando…' : 'Salvar item'}</span>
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
