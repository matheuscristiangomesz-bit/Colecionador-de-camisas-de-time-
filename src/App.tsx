import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CollectionView } from './components/CollectionView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ItemDetailView } from './components/ItemDetailView';
import { ItemFormView } from './components/ItemFormView';
import { ProfileView } from './components/ProfileView';
import { StatsView } from './components/StatsView';
import { Toast } from './components/Toast';
import {
  downloadBackupFile,
  exportCollectionExcel,
  exportCollectionPdf,
} from './lib/export';
import {
  buildBackupV2,
  deleteAcervoItem,
  initAndMigrateStore,
  type PendingPhotoUpload,
  restoreBackupJson,
  saveAcervoItem,
  saveProfile,
  toggleFavorite,
} from './lib/indexedDbStore';
import {
  type AcervoFilters,
  type AcervoItem,
  type AppRoute,
  type CollectorProfile,
  EMPTY_FILTERS,
  ITEM_CATEGORIES,
  type ItemCategory,
} from './types/acervo';

function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#/, '');
  if (clean.startsWith('nova-')) {
    const candidate = clean.slice(5) as ItemCategory;
    if (ITEM_CATEGORIES.includes(candidate)) {
      return { view: 'nova', presetCategory: candidate };
    }
  }
  if (clean === 'nova') return { view: 'nova' };
  if (clean.startsWith('editar-')) return { view: 'editar', id: clean.slice(7) };
  if (clean.startsWith('item-')) return { view: 'item', id: clean.slice(5) };
  if (clean.startsWith('camisa-')) return { view: 'item', id: clean.slice(7) };
  if (clean === 'colecao') return { view: 'colecao' };
  if (clean === 'estatisticas') return { view: 'estatisticas' };
  if (clean === 'perfil') return { view: 'perfil' };
  return { view: 'painel' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash));
  const [profile, setProfile] = useState<CollectorProfile>({ nome: '', bio: '' });
  const [items, setItems] = useState<AcervoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AcervoFilters>(EMPTY_FILTERS);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  const navigate = useCallback((hash: string) => {
    const target = hash.startsWith('#') ? hash : `#${hash}`;
    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setRoute(parseHashRoute(target));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    initAndMigrateStore()
      .then(({ items: loadedItems, profile: loadedProfile }) => {
        if (!active) return;
        setItems(loadedItems);
        setProfile(loadedProfile);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Erro ao carregar banco local:', err);
        if (!active) return;
        setLoading(false);
        showToast('Não foi possível abrir o armazenamento local do navegador.');
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSaveItem = useCallback(
    async (params: {
      draft: AcervoItem;
      newPhotos: PendingPhotoUpload[];
      removedFotoIds: string[];
      newTicketFile: File | null;
      removeTicketFoto: boolean;
    }) => {
      const existing = params.draft.id
        ? items.find((i) => i.id === params.draft.id) ?? null
        : null;

      const { saved, items: nextItems, createdEstadio } = await saveAcervoItem({
        ...params,
        existing,
        allItems: items,
      });

      setItems(nextItems);
      showToast(
        createdEstadio
          ? `Salvo! Estádio "${createdEstadio.nome}" criado e vinculado.`
          : existing
            ? 'Item atualizado.'
            : 'Item cadastrado.',
      );
      navigate(`item-${saved.id}`);
    },
    [items, navigate, showToast],
  );

  const handleToggleFav = useCallback(
    async (item: AcervoItem) => {
      const updated = await toggleFavorite(item);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      showToast(updated.fav ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.');
    },
    [showToast],
  );

  const handleDeleteItem = useCallback(
    async (item: AcervoItem) => {
      const remaining = await deleteAcervoItem(item, items);
      setItems(remaining);
      showToast('Item excluído.');
      navigate('colecao');
    },
    [items, navigate, showToast],
  );

  const handleSaveProfile = useCallback(
    async (nome: string, bio: string) => {
      const saved = await saveProfile({ nome, bio });
      setProfile(saved);
      showToast('Perfil salvo.');
    },
    [showToast],
  );

  const handleExportExcel = useCallback(() => {
    exportCollectionExcel(items);
    showToast('Planilha Excel gerada.');
  }, [items, showToast]);

  const handleExportPdf = useCallback(() => {
    exportCollectionPdf(items, profile);
    showToast('PDF gerado.');
  }, [items, profile, showToast]);

  const handleExportBackup = useCallback(async () => {
    const backup = await buildBackupV2(profile, items);
    downloadBackupFile(backup);
    showToast('Backup baixado.');
  }, [profile, items, showToast]);

  const handleRestoreBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const result = await restoreBackupJson(text, (msg) => showToast(msg));
        setItems(result.items);
        setProfile(result.profile);
        showToast(
          `Backup restaurado (${result.importedItens} itens, ${result.importedFotos} fotos).`,
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Não foi possível restaurar o backup.',
        );
      }
    },
    [showToast],
  );

  const handleFilterCategory = useCallback(
    (categoria: ItemCategory) => {
      setFilters({ ...EMPTY_FILTERS, categoria });
      navigate('colecao');
    },
    [navigate],
  );

  const currentItem =
    route.view === 'item' || route.view === 'editar'
      ? items.find((i) => i.id === route.id) ?? null
      : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#08101f] text-[#eef1f8]">
        <Header route={route} onNavigate={navigate} />

        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-5 md:px-8 py-8 pb-20">
          {loading && route.view !== 'painel' && route.view !== 'colecao' ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-[#93a0bd]">
              <Loader2 className="w-7 h-7 animate-spin text-[#d9b45b]" aria-hidden="true" />
              <span className="text-sm">Carregando seu acervo…</span>
            </div>
          ) : route.view === 'painel' ? (
            <DashboardView
              profile={profile}
              items={items}
              loading={loading}
              onNavigate={navigate}
              onFilterCategory={handleFilterCategory}
            />
          ) : route.view === 'colecao' ? (
            <CollectionView
              items={items}
              loading={loading}
              filters={filters}
              viewMode={viewMode}
              onFiltersChange={setFilters}
              onViewModeChange={setViewMode}
              onNavigate={navigate}
            />
          ) : route.view === 'nova' ? (
            <ItemFormView
              presetCategory={route.presetCategory}
              allItems={items}
              onSave={handleSaveItem}
              onCancel={() => navigate('colecao')}
            />
          ) : route.view === 'editar' ? (
            currentItem ? (
              <ItemFormView
                existing={currentItem}
                allItems={items}
                onSave={handleSaveItem}
                onCancel={() => navigate(`item-${currentItem.id}`)}
              />
            ) : (
              <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
                <p className="text-[#eef1f8] font-semibold">Item não encontrado.</p>
                <button
                  type="button"
                  onClick={() => navigate('colecao')}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#233252] text-[#d9b45b] hover:border-[#d9b45b] cursor-pointer"
                >
                  Voltar para coleção
                </button>
              </div>
            )
          ) : route.view === 'item' ? (
            currentItem ? (
              <ItemDetailView
                item={currentItem}
                allItems={items}
                onBack={() => navigate('colecao')}
                onEdit={(id) => navigate(`editar-${id}`)}
                onOpenItem={(id) => navigate(`item-${id}`)}
                onToggleFav={handleToggleFav}
                onDelete={handleDeleteItem}
              />
            ) : (
              <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
                <p className="text-[#eef1f8] font-semibold">Item não encontrado.</p>
                <button
                  type="button"
                  onClick={() => navigate('colecao')}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#233252] text-[#d9b45b] hover:border-[#d9b45b] cursor-pointer"
                >
                  Voltar para coleção
                </button>
              </div>
            )
          ) : route.view === 'estatisticas' ? (
            <StatsView items={items} />
          ) : (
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
        </main>

        <footer className="border-t border-[#233252] py-6 px-4 sm:px-5 md:px-8 text-center text-xs text-[#93a0bd]">
          Meu Acervo · Camisas · Cards · Álbuns · Fotos · Jogos · Estádios
        </footer>

        <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
      </div>
    </ErrorBoundary>
  );
}
