import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initGoogleDriveAutoSync } from '@/lib/googleDriveSync';
import { initAppTheme } from '@/lib/theme';
import { RollEngineFloating } from '@/components/RollEngineFloating';
import Library from './pages/Library';

const CharacterPage = lazy(() => import('./pages/CharacterPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center text-sm font-display text-ink-faded">
    Loading…
  </div>
);

const useHashRouter =
  typeof window !== 'undefined' &&
  (window.location.protocol === 'file:' || window.location.hostname.endsWith('.github.io'));
const Router = useHashRouter ? HashRouter : BrowserRouter;

const App = () => {
  useEffect(() => {
    initAppTheme();
    initGoogleDriveAutoSync();
  }, []);

  return (
    <TooltipProvider>
      <Sonner />
      <Router>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/character/:id" element={<CharacterPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <RollEngineFloating />
      </Router>
    </TooltipProvider>
  );
};

export default App;
