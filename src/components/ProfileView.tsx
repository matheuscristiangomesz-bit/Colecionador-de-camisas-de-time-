import { Download, FileSpreadsheet, FileText, Loader2, LogOut, Upload } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import { type Camisa, type CollectorProfile, SCHEMA_LIMITS } from '../types/collection';

interface ProfileViewProps {
  profile: CollectorProfile | null;
  userEmail: string | null;
  items: Camisa[];
  onSaveProfile: (nome: string, bio: string) => Promise<void>;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onExportBackup: () => Promise<void>;
  onRestoreBackup: (file: File) => Promise<void>;
  onLogout: () => Promise<void>;
}

const INPUT_CLASS =
  'w-full mt-1.5 px-3 py-2.5 text-sm bg-[#0c1528] border border-[#233252] rounded-md text-[#eef1f8] placeholder:text-[#93a0bd]/60 focus:border-[#d9b45b] focus:outline-none';

export function ProfileView({
  profile,
  userEmail,
  items,
  onSaveProfile,
  onExportExcel,
  onExportPdf,
  onExportBackup,
  onRestoreBackup,
  onLogout,
}: ProfileViewProps) {
  const [nome, setNome] = useState(profile?.nome ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setNome(profile?.nome ?? '');
    setBio(profile?.bio ?? '');
  }, [profile?.nome, profile?.bio]);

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight text-[#eef1f8]">Perfil do colecionador</h1>
          {userEmail && <p className="text-sm text-[#93a0bd]">{userEmail}</p>}
        </div>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-md border border-[#233252] text-[#b8c2d9] hover:border-[#d9b45b] hover:text-[#eef1f8] transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sair</span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#101b31] border border-[#233252] rounded-xl p-6 space-y-4"
      >
        <label className="block text-xs font-medium text-[#93a0bd]">
          Nome
          <input
            type="text"
            maxLength={SCHEMA_LIMITS.PROFILE_NOME_MAX}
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
            maxLength={SCHEMA_LIMITS.PROFILE_BIO_MAX}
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
          <h2 className="text-2xl font-bold text-[#eef1f8]">Exportar e backup</h2>
          <p className="text-sm text-[#93a0bd] tabular-nums">
            {items.length} {items.length === 1 ? 'camisa cadastrada' : 'camisas cadastradas'} prontas para exportação.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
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

          <button
            type="button"
            disabled={exportingBackup}
            onClick={() => void handleBackupClick()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0c1528] border border-[#233252] text-[#eef1f8] hover:border-[#d9b45b] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {exportingBackup ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#d9b45b]" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4 text-[#d9b45b]" aria-hidden="true" />
            )}
            <span>Baixar backup</span>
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
            Compatível com backups gerados neste aplicativo ou na versão anterior do Camisa Collection.
          </p>
        </div>
      </section>
    </div>
  );
}
