import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { CollectionView } from './components/CollectionView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider, useFirebaseAuth } from './components/FirebaseProvider';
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
import { db, getFriendlyErrorMessage, handleFirestoreError, OperationType } from './lib/firebase';
import {
  camisasCollectionPath,
  deleteCamisaWithFotos,
  getCollectorProfile,
  listAllFotos,
  restoreBackupToFirestore,
  saveCamisa,
  saveCollectorProfile,
  toggleCamisaFlag,
} from './lib/firestoreService';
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

function CamisaCollectionApp() {
  const { user, authReady, signingIn, signInWithGoogle, logout } = useFirebaseAuth();

  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash));
  const [items, setItems] = useState<Camisa[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [profile, setProfile] = useState<CollectorProfile | null>(null);
  const [hasProfileDoc, setHasProfileDoc] = useState(false);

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

  // Load collector profile + subscribe to user's jerseys
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setItems([]);
      setProfile(null);
      setHasProfileDoc(false);
      setLoadingItems(false);
      return;
    }

    let cancelled = false;
    setLoadingItems(true);

    getCollectorProfile(uid)
      .then((p) => {
        if (cancelled) return;
        setProfile(p);
        setHasProfileDoc(Boolean(p));
      })
      .catch((err) => {
        if (!cancelled) showToast(getFriendlyErrorMessage(err), 'error');
      });

    const path = camisasCollectionPath(uid);
    const liveQuery = query(
      collection(db, 'users', uid, 'camisas'),
      where('ownerId', '==', uid),
      limit(500),
    );

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const list: Camisa[] = snapshot.docs.map((docSnap) => ({
          ...(docSnap.data() as Omit<Camisa, 'id'>),
          id: docSnap.id,
        }));
        setItems(list);
        setLoadingItems(false);
      },
      (error) => {
        setLoadingItems(false);
        showToast(getFriendlyErrorMessage(error), 'error');
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, uid, showToast]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Você saiu da sua conta.');
      navigate('painel');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleSaveCamisa = async (
    form: CamisaFormData,
    files: File[],
    replacePhotos: boolean,
    existing?: Camisa | null,
  ) => {
    if (!uid) return;
    try {
      const saved = await saveCamisa({
        userId: uid,
        existing,
        form,
        files,
        replacePhotos,
      });
      showToast('Camisa salva.', 'success');
      navigate(`camisa-${saved.id}`);
    } catch (err) {
      const msg = getFriendlyErrorMessage(err);
      showToast(msg, 'error');
      throw new Error(msg);
    }
  };

  const handleToggleFlag = async (camisa: Camisa, flag: 'fav' | 'rara') => {
    if (!uid) return;
    try {
      await toggleCamisaFlag(uid, camisa.id, flag, !camisa[flag]);
      showToast(
        flag === 'fav'
          ? !camisa.fav
            ? 'Adicionada às favoritas.'
            : 'Removida das favoritas.'
          : !camisa.rara
            ? 'Marcada como rara.'
            : 'Desmarcada como rara.',
        'success',
      );
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleDeleteCamisa = async (camisa: Camisa) => {
    if (!uid) return;
    try {
      await deleteCamisaWithFotos(uid, camisa);
      showToast('Camisa excluída.', 'success');
      navigate('colecao');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleSaveProfile = async (nome: string, bio: string) => {
    if (!uid) return;
    try {
      const saved = await saveCollectorProfile(uid, nome, bio, hasProfileDoc);
      setProfile(saved);
      setHasProfileDoc(true);
      showToast('Perfil salvo.', 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleExportExcel = () => {
    try {
      exportCollectionExcel(items);
      showToast('Planilha Excel gerada.', 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleExportPdf = () => {
    try {
      exportCollectionPdf(items, profile);
      showToast('PDF gerado.', 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleExportBackup = async () => {
    if (!uid) return;
    try {
      const fotos = await listAllFotos(uid);
      exportBackupJson(profile, items, fotos);
      showToast('Backup JSON baixado.', 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleRestoreBackup = async (file: File) => {
    if (!uid) return;
    try {
      const text = await file.text();
      const backup = parseBackupJson(text);
      showToast('Restaurando backup…');
      const { importedCamisas, importedFotos } = await restoreBackupToFirestore(
        uid,
        backup,
        hasProfileDoc,
        (msg) => showToast(msg),
      );
      if (backup.perfil) {
        setProfile({
          ownerId: uid,
          nome: String(backup.perfil.nome ?? ''),
          bio: String(backup.perfil.bio ?? ''),
        });
        setHasProfileDoc(true);
      }
      showToast(
        `Backup restaurado: ${importedCamisas} camisas e ${importedFotos} fotos.`,
        'success',
      );
    } catch (err) {
      showToast(getFriendlyErrorMessage(err), 'error');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#08101f] text-[#eef1f8] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-[#d9b45b] animate-spin" aria-hidden="true" />
        <p className="text-sm text-[#93a0bd]">Carregando sua coleção…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthGate signingIn={signingIn} onSignIn={() => void handleSignIn()} />
        <Toast
          message={toast?.message ?? null}
          tone={toast?.tone}
          onClose={() => setToast(null)}
        />
      </>
    );
  }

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
            loading={loadingItems}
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
          (loadingItems ? (
            <p className="text-sm text-[#93a0bd]">Carregando camisa…</p>
          ) : activeItem ? (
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
              <p className="text-[#eef1f8] font-semibold">Camisa não encontrada.</p>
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
          (loadingItems ? (
            <p className="text-sm text-[#93a0bd]">Carregando camisa…</p>
          ) : activeItem ? (
            <JerseyDetailView
              userId={user.uid}
              camisa={activeItem}
              onToggleFlag={(flag) => handleToggleFlag(activeItem, flag)}
              onDelete={() => handleDeleteCamisa(activeItem)}
              onEdit={() => navigate(`editar-${activeItem.id}`)}
              onBack={() => navigate('colecao')}
            />
          ) : (
            <div className="bg-[#101b31] border border-[#233252] rounded-xl p-8 text-center space-y-3">
              <p className="text-[#eef1f8] font-semibold">Camisa não encontrada.</p>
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
            userEmail={user.email}
            items={items}
            onSaveProfile={handleSaveProfile}
            onExportExcel={handleExportExcel}
            onExportPdf={handleExportPdf}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
            onLogout={handleLogout}
          />
        )}

        {route.view === 'painel' && (
          <DashboardView
            profile={profile}
            items={items}
            loading={loadingItems}
            onNavigate={navigate}
          />
        )}
      </main>

      <footer className="border-t border-[#233252]/70 py-5 px-5 md:px-8">
        <div className="max-w-[1180px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#93a0bd]">
          <span>Camisa Collection</span>
          <span>Catálogo pessoal de camisas de futebol</span>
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
      <FirebaseProvider>
        <CamisaCollectionApp />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
