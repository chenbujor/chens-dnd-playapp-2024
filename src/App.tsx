import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initGoogleDriveAutoSync } from '@/lib/googleDriveSync';
import { initAppTheme } from '@/lib/theme';
import { RollEngineFloating } from '@/components/RollEngineFloating';
import Library from './pages/Library';
import NotFound from './pages/NotFound';
import CharacterPage from './pages/CharacterPage';
import LibraryPage from './pages/LibraryPage';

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
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/character/:id" element={<CharacterPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <RollEngineFloating />
      </Router>
    </TooltipProvider>
  );
};

export default App;
