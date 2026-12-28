import { useCallback, useEffect, useRef, useState } from 'react';
import { CollectionView } from './components/CollectionView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { JerseyDetailView } from './components/JerseyDetailView';
import { JerseyFormView } from './components/JerseyFormView';
import { ProfileView } from './components/ProfileView';
import { StatsView } from './components/StatsView';
import { Toast } from './components/Toast';
import {
  exportBackupJson,
  exportCollectionExcel,
  exportCollectionPdf,
  parseBackupJson,
} from './lib/export';
import {
  deleteLocalCamisaWithFotos,
  getLocalProfile,
  listAllLocalFotos,
  listLocalCamisas,
  restoreLocalBackup,
  saveLocalCamisa,
  saveLocalProfile,
  toggleLocalCamisaFlag,
} from './lib/localCollectionService';
import {
  type AppRoute,
  type Camisa,
  type CamisaFormData,
  type CollectionFilters,
  type CollectorProfile,
  EMPTY_FILTERS,
} from './types/collection';

function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#/, '');
  if (!clean || clean === 'painel') return { view: 'painel' };
  if (clean === 'colecao') return { view: 'colecao' };
  if (clean === 'nova') return { view: 'nova' };
  if (clean === 'estatisticas') return { view: 'estatisticas' };
  if (clean === 'perfil') return { view: 'perfil' };
  if (clean.startsWith('editar-')) return { view: 'editar', id: clean.slice('editar-'.length) };
  if (clean.startsWith('camisa-')) return { view: 'camisa', id: clean.slice('camisa-'.length) };
  return { view: 'painel' };
}

function getLocalErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Não foi possível concluir. Tente novamente.';
}

function CamisaCollectionApp() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash));
  const [items, setItems] = useState<Camisa[]>(() => listLocalCamisas());
  const [profile, setProfile] = useState<CollectorProfile | null>(() => getLocalProfile());

  const [filters, setFilters] = useState<CollectionFilters>(EMPTY_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [toast, setToast] = useState<{ message: string; tone: 'default' | 'error' | 'success' } | null>(
    null,
  );
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'error' | 'success' = 'default') => {
      setToast({ message, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
    },
    [],
  );

  const navigate = useCallback((hash: string) => {
    window.location.hash = hash;
    setRoute(parseHashRoute(hash));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSaveCamisa = async (
    form: CamisaFormData,
    files: File[],
    replacePhotos: boolean,
    existing?: Camisa | null,
  ) => {
    try {
      const { saved, items: nextItems } = await saveLocalCamisa({
        existing,
        form,
        files,
        replacePhotos,
      });
      setItems(nextItems);
      showToast('Item salvo.', 'success');
      navigate(`camisa-${saved.id}`);
    } catch (err) {
      const msg = getLocalErrorMessage(err);
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleToggleFlag = async (camisa: Camisa, flag: 'fav' | 'rara') => {
    try {
      const next = toggleLocalCamisaFlag(camisa.id, flag, !camisa[flag]);
      setItems(next);
      showToast(
        flag === 'fav'
          ? !camisa.fav
            ? 'Adicionado aos favoritos.'
            : 'Removido dos favoritos.'
          : !camisa.rara
            ? 'Marcado como raro.'
            : 'Desmarcado como raro.',
        'success',
      );
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleDeleteCamisa = async (camisa: Camisa) => {
    try {
      const next = await deleteLocalCamisaWithFotos(camisa);
      setItems(next);
      showToast('Item excluído.', 'success');
      navigate('colecao');
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleSaveProfile = async (nome: string, bio: string) => {
    try {
      const saved = saveLocalProfile(nome, bio);
      setProfile(saved);
      showToast('Perfil salvo.', 'success');
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleExportExcel = () => {
    try {
      exportCollectionExcel(items);
      showToast('Planilha Excel gerada.', 'success');
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleExportPdf = () => {
    try {
      exportCollectionPdf(items, profile);
      showToast('PDF gerado.', 'success');
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleExportBackup = async () => {
    try {
      const fotos = await listAllLocalFotos();
      exportBackupJson(profile, items, fotos);
      showToast('Backup JSON baixado.', 'success');
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const text = await file.text();
      const backup = parseBackupJson(text);
      showToast('Restaurando backup…');
      const { importedCamisas, importedFotos, camisas, profile: restoredProfile } =
        await restoreLocalBackup(backup, (msg) => showToast(msg));
      setItems(camisas);
      if (restoredProfile) {
        setProfile(restoredProfile);
      }
      showToast(
        `Backup restaurado: ${importedCamisas} itens e ${importedFotos} fotos.`,
        'success',
      );
    } catch (err) {
      showToast(getLocalErrorMessage(err), 'error');
    }
  };

  const activeItem =
    route.view === 'camisa' || route.view === 'editar'
      ? items.find((i) => i.id === route.id) ?? null
      : null;

  return (
    <div className="min-h-screen bg-[#08101f] text-[#eef1f8] flex flex-col">
      <Header route={route} onNavigate={navigate} />

      <main className="flex-1 w-full max-w-[1180px] mx-auto px-5 md:px-8 pt-8 pb-20">
        {route.view === 'colecao' && (
          <CollectionView
            items={items}
            loading={false}
            filters={filters}
            viewMode={viewMode}
            onFiltersChange={setFilters}
            onViewModeChange={setViewMode}
            onNavigate={navigate}
          />
        )}

        {route.view === 'nova' && (
          <JerseyFormView
            allItems={items}
            onSave={(form, files, replace) => handleSaveCamisa(form, files, replace, null)}
            onCancel={() => navigate('colecao')}
          />
        )}

        {route.view === 'editar' &&
          (activeItem ? (
            <JerseyFormView
              existing={activeItem}
              allItems={items}
              onSave={(form, files, replace) =>
                handleSaveCamisa(form, files, replace, activeItem)
              }
              onCancel={() => navigate(`camisa-${activeItem.id}`)}
            />
          ) : (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
              <p className="text-[#eef1f8] font-semibold">Item não encontrado.</p>
              <button
                type="button"
                onClick={() => navigate('colecao')}
                className="px-4 py-2 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md cursor-pointer"
              >
                Voltar à coleção
              </button>
            </div>
          ))}

        {route.view === 'camisa' &&
          (activeItem ? (
            <JerseyDetailView
              camisa={activeItem}
              onToggleFlag={(flag) => handleToggleFlag(activeItem, flag)}
              onDelete={() => handleDeleteCamisa(activeItem)}
              onEdit={() => navigate(`editar-${activeItem.id}`)}
              onBack={() => navigate('colecao')}
            />
          ) : (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
              <p className="text-[#eef1f8] font-semibold">Item não encontrado.</p>
              <button
                type="button"
                onClick={() => navigate('colecao')}
                className="px-4 py-2 bg-[#d9b45b] text-[#08101f] font-semibold text-sm rounded-md cursor-pointer"
              >
                Voltar à coleção
              </button>
            </div>
          ))}

        {route.view === 'estatisticas' && <StatsView items={items} />}

        {route.view === 'perfil' && (
          <ProfileView
            profile={profile}
            items={items}
            onSaveProfile={handleSaveProfile}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
          />
        )}

        {route.view === 'painel' && (
          <DashboardView
            profile={profile}
            items={items}
            loading={false}
            onNavigate={navigate}
          />
        )}
      </main>

      <footer className="border-t border-[#233252]/70 py-5 px-5 md:px-8">
        <div className="max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#93a0bd]">
          <span>Meu Acervo</span>
          <span>Camisas de futebol · Cards esportivos · Miniaturas de carros</span>
        </div>
      </footer>

      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone}
        onClose={() => setToast(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CamisaCollectionApp />
    </ErrorBoundary>
  );
}
