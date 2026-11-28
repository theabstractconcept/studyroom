import { useCallback, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Doodles from './components/Doodles';
import Splash from './components/Splash';
import ProtectedRoute from './components/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import RoomPage from './pages/RoomPage';
import DemoRoom from './pages/DemoRoom';
import History from './pages/History';

export default function App() {
  // The quote shows once per browser tab session
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('sr_seen'));
  const finishSplash = useCallback(() => {
    sessionStorage.setItem('sr_seen', '1');
    setSplash(false);
  }, []);

  return (
    <>
      <Doodles />
      {splash ? (
        <Splash onDone={finishSplash} />
      ) : (
        <>
          <Navbar />
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/demo" element={<DemoRoom />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/room/:code" element={<RoomPage />} />
              <Route path="/history" element={<History />} />
            </Route>
            <Route path="*" element={<p className="center muted">Page not found.</p>} />
          </Routes>
        </>
      )}
    </>
  );
}
