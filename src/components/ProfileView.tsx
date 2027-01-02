import {
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Loader2,
  Upload,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { type AcervoItem, type CollectorProfile, LIMITS } from '../types/acervo';

interface ProfileViewProps {
  profile: CollectorProfile;
  items: AcervoItem[];
  reduceMotion: boolean;
  onToggleReduceMotion: () => void;
  onSaveProfile: (nome: string, bio: string) => Promise<void>;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onExportBackup: () => Promise<void>;
  onRestoreBackup: (file: File) => Promise<void>;
}

const INPUT_CLASS =
  'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#0c1528] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/60 focus:border-[#d4af55] focus:outline-none';

export function ProfileView({
  profile,
  items,
  reduceMotion,
  onToggleReduceMotion,
  onSaveProfile,
  onExportExcel,
  onExportPdf,
  onExportBackup,
  onRestoreBackup,
}: ProfileViewProps) {
  const [nome, setNome] = useState(profile.nome);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setNome(profile.nome);
    setBio(profile.bio);
  }, [profile.nome, profile.bio]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile(nome, bio);
    } finally {
      setSaving(false);
    }
  };

  const handleBackupClick = async () => {
    setExportingBackup(true);
    try {
      await onExportBackup();
    } finally {
      setExportingBackup(false);
    }
  };

  const handleRestoreChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoring(true);
    try {
      await onRestoreBackup(file);
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="space-y-1">
        <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">Perfil e backup</h1>
        <p className="text-sm text-[#93a0bd] inline-flex items-center gap-1.5">
          <HardDrive className="w-4 h-4 text-[#d9b45b] shrink-0" aria-hidden="true" />
          <span>Todos os itens e fotos ficam salvos neste navegador (IndexedDB), sem precisar de login.</span>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4"
      >
        <label className="block text-xs font-medium text-[#93a0bd]">
          Nome do colecionador
          <input
            type="text"
            maxLength={LIMITS.SHORT_MAX}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Como deseja chamar seu acervo"
            className={INPUT_CLASS}
          />
        </label>

        <label className="block text-xs font-medium text-[#93a0bd]">
          Sobre a coleção
          <textarea
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Conte um pouco sobre seu foco de coleção…"
            className={INPUT_CLASS}
          />
        </label>

        <div className="pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md hover:bg-[#e6c675] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{saving ? 'Salvando…' : 'Salvar perfil'}</span>
          </button>
        </div>
      </form>

      <section className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[#eef1f8]">Backup e exportação</h2>
          <p className="text-sm text-[#93a0bd] tabular-nums">
            {items.length} {items.length === 1 ? 'item salvo' : 'itens salvos'} neste navegador.
            Baixe um arquivo de backup para guardar ou restaurar em outro aparelho.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={exportingBackup}
            onClick={() => void handleBackupClick()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#d9b45b] text-[#08101f] hover:bg-[#e6c675] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportingBackup ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Baixar backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0c1528] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            <span>Exportar Excel</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0c1528] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            <span>Exportar PDF</span>
          </button>
        </div>

        <div className="border-t border-[#233252] pt-4 space-y-2">
          <label className="block text-xs font-medium text-[#93a0bd]">
            Restaurar backup (.json)
            <div className="mt-2 flex items-center gap-3">
              <input
                type="file"
                accept=".json,application/json"
                disabled={restoring}
                onChange={(e) => void handleRestoreChange(e)}
                className="w-full text-xs text-[#b8c2d9] file:mr-3 file:py-2 file:px-3.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#162440] file:text-[#d9b45b] hover:file:bg-[#233252] file:cursor-pointer"
              />
              {restoring && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#d9b45b] whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                  <span>Restaurando…</span>
                </span>
              )}
            </div>
          </label>
          <p className="text-xs text-[#93a0bd]/80">
            Compatível com backups do Meu Acervo (v2) e da versão anterior.
          </p>
        </div>
      </section>

      <section className="bg-[#0b1222] border border-[#d4af55]/30 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <h2 className="text-2xl font-semibold text-[#f2eee4]">Animações do museu</h2>
          <p className="text-sm text-[#c8c3b6]">
            Ative para deixar as transições entre o saguão, as salas e as peças totalmente instantâneas.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleReduceMotion}
          aria-pressed={reduceMotion}
          className={`px-4 py-2.5 text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap min-h-[42px] ${
            reduceMotion
              ? 'bg-[#d4af55] border-[#d4af55] text-[#140f06]'
              : 'bg-[#0e1627] border-[#26344f] text-[#f2eee4] hover:border-[#d4af55]'
          }`}
        >
          {reduceMotion ? 'Animações reduzidas: ativado' : 'Reduzir animações'}
        </button>
      </section>
    </div>
  );
}
