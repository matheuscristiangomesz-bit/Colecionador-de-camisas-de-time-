import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CollectionView } from './components/CollectionView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ItemDetailView } from './components/ItemDetailView';
import { ItemFormView } from './components/ItemFormView';
import { MuseumLobbyView } from './components/MuseumLobbyView';
import { MuseumMapModal } from './components/MuseumMapModal';
import { MuseumNavBar } from './components/MuseumNavBar';
import { MuseumRoomView } from './components/MuseumRoomView';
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
  getMuseumRoom,
  loadReduceMotionPref,
  saveReduceMotionPref,
} from './lib/museum';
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
  if (clean.startsWith('sala-')) {
    const candidate = clean.slice(5) as ItemCategory;
    if (ITEM_CATEGORIES.includes(candidate)) {
      return { view: 'sala', categoria: candidate };
    }
  }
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
  const [mapOpen, setMapOpen] = useState(false);
  const [enteringRoom, setEnteringRoom] = useState<ItemCategory | null>(null);
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => loadReduceMotionPref());
  const enterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveReduceMotionPref(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
    };
  }, []);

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
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [reduceMotion]);

  const handleEnterRoom = useCallback(
    (categoria: ItemCategory) => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
      }
      // Subtle portal transition when walking out of the lobby
      if (route.view === 'painel' && !reduceMotion) {
        setEnteringRoom(categoria);
        enterTimerRef.current = window.setTimeout(() => {
          setEnteringRoom(null);
          navigate(`sala-${categoria}`);
        }, 210);
      } else {
        setEnteringRoom(null);
        navigate(`sala-${categoria}`);
      }
    },
    [route.view, reduceMotion, navigate],
  );

  const handleToggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => {
      const next = !prev;
      showToast(next ? 'Animações reduzidas.' : 'Animações restauradas.');
      return next;
    });
  }, [showToast]);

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
            ? 'Peça atualizada.'
            : 'Peça adicionada ao museu.',
      );
      navigate(`item-${saved.id}`);
    },
    [items, navigate, showToast],
  );

  const handleToggleFav = useCallback(
    async (item: AcervoItem) => {
      const updated = await toggleFavorite(item);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      showToast(updated.fav ? 'Adicionada aos favoritos.' : 'Removida dos favoritos.');
    },
    [showToast],
  );

  const handleDeleteItem = useCallback(
    async (item: AcervoItem) => {
      const remaining = await deleteAcervoItem(item, items);
      setItems(remaining);
      showToast('Peça excluída.');
      navigate(`sala-${item.categoria}`);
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

  const currentItem =
    route.view === 'item' || route.view === 'editar'
      ? items.find((i) => i.id === route.id) ?? null
      : null;

  const currentBreadcrumb = (() => {
    if (route.view === 'sala') {
      const r = getMuseumRoom(route.categoria);
      return `${r.roman} · ${r.plaqueTitle}`;
    }
    if (route.view === 'item' && currentItem) {
      const r = getMuseumRoom(currentItem.categoria);
      return `${r.roman} · ${r.plaqueTitle}`;
    }
    if (route.view === 'colecao') return 'Acervo completo';
    if (route.view === 'estatisticas') return 'Estatísticas';
    if (route.view === 'perfil') return 'Perfil e backup';
    if (route.view === 'nova') return 'Catalogar nova peça';
    if (route.view === 'editar') return 'Editar peça';
    return undefined;
  })();

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col text-[#f2eee4]">
        <Header route={route} onNavigate={navigate} />

        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-5 md:px-8 py-6 sm:py-8 pb-20">
          {route.view !== 'painel' && (
            <MuseumNavBar
              currentLabel={currentBreadcrumb}
              onGoLobby={() => navigate('painel')}
              onOpenMap={() => setMapOpen(true)}
            />
          )}

          {loading && route.view !== 'painel' && route.view !== 'colecao' && route.view !== 'sala' ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3 text-[#c8c3b6]">
              <Loader2 className="w-7 h-7 animate-spin text-[#d4af55]" aria-hidden="true" />
              <span className="text-sm">Carregando o museu…</span>
            </div>
          ) : route.view === 'painel' ? (
            <MuseumLobbyView
              profile={profile}
              items={items}
              loading={loading}
              enteringRoom={enteringRoom}
              reduceMotion={reduceMotion}
              onEnterRoom={handleEnterRoom}
              onOpenItem={(id) => navigate(`item-${id}`)}
              onOpenMap={() => setMapOpen(true)}
              onNavigate={navigate}
              onToggleReduceMotion={handleToggleReduceMotion}
            />
          ) : route.view === 'sala' ? (
            <MuseumRoomView
              categoria={route.categoria}
              items={items}
              loading={loading}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onOpenItem={(id) => navigate(`item-${id}`)}
              onAddPiece={(cat) => navigate(`nova-${cat}`)}
              onEnterRoom={handleEnterRoom}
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
              onCancel={() =>
                navigate(route.presetCategory ? `sala-${route.presetCategory}` : 'painel')
              }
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
              <div className="bg-[#0b1222] border border-[#26344f] rounded-xl p-8 text-center space-y-3">
                <p className="text-[#f2eee4] font-semibold">Peça não encontrada.</p>
                <button
                  type="button"
                  onClick={() => navigate('painel')}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#d4af55]/45 text-[#e5c676] hover:border-[#e5c676] cursor-pointer"
                >
                  Voltar ao saguão
                </button>
              </div>
            )
          ) : route.view === 'item' ? (
            currentItem ? (
              <ItemDetailView
                item={currentItem}
                allItems={items}
                onBack={() => navigate(`sala-${currentItem.categoria}`)}
                onEdit={(id) => navigate(`editar-${id}`)}
                onOpenItem={(id) => navigate(`item-${id}`)}
                onToggleFav={handleToggleFav}
                onDelete={handleDeleteItem}
              />
            ) : (
              <div className="bg-[#0b1222] border border-[#26344f] rounded-xl p-8 text-center space-y-3">
                <p className="text-[#f2eee4] font-semibold">Peça não encontrada.</p>
                <button
                  type="button"
                  onClick={() => navigate('painel')}
                  className="px-4 py-2 text-sm font-semibold rounded-md border border-[#d4af55]/45 text-[#e5c676] hover:border-[#e5c676] cursor-pointer"
                >
                  Voltar ao saguão
                </button>
              </div>
            )
          ) : route.view === 'estatisticas' ? (
            <StatsView items={items} />
          ) : (
            <ProfileView
              profile={profile}
              items={items}
              reduceMotion={reduceMotion}
              onToggleReduceMotion={handleToggleReduceMotion}
              onSaveProfile={handleSaveProfile}
              onExportExcel={handleExportExcel}
              onExportPdf={handleExportPdf}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
            />
          )}
        </main>

        <footer className="border-t border-[#d4af55]/20 py-6 px-4 sm:px-5 md:px-8 text-center text-xs text-[#9d9a92]">
          Meu Acervo · Museu da Coleção · Camisas · Cards · Álbuns · Fotos · Jogos · Estádios
        </footer>

        <MuseumMapModal
          open={mapOpen}
          route={route}
          items={items}
          onClose={() => setMapOpen(false)}
          onGoLobby={() => navigate('painel')}
          onEnterRoom={handleEnterRoom}
          onNavigate={navigate}
        />

        <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
      </div>
    </ErrorBoundary>
  );
}
