import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { CircularProgress } from '@mui/material';
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import './styles/global.css';
import { useAuth } from './context/AuthContext/AuthContext.ts';
import { AuthProvider } from './context/AuthContext/AuthContext.tsx';
import { AppThemeProvider } from './context/ThemeContext/ThemeContext.tsx';
import { registerServiceWorker } from './utils/registerServiceWorker.ts';

const App = lazy(() => import('./app/App/App.tsx'));
const AuthPage = lazy(() =>
  import('./features/auth/pages/AuthPage/AuthPage.tsx').then((m) => ({
    default: m.AuthPage,
  })),
);

registerServiceWorker();

function RootGate() {
  const { user, loading } = useAuth();

  const spinner = (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      role="status"
      aria-label="Loading wtrack"
    >
      <CircularProgress size={30} />
    </div>
  );

  if (loading) {
    return spinner;
  }

  return <Suspense fallback={spinner}>{user ? <App /> : <AuthPage />}</Suspense>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppThemeProvider>
      <AuthProvider>
        <RootGate />
      </AuthProvider>
    </AppThemeProvider>
  </StrictMode>,
);
