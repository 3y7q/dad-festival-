import { AnimatePresence } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SchoolBadge, ThemeToggle } from './components/ui';
import { useStore } from './lib/store';
import Home from './pages/Home';
import MapPage from './pages/MapPage';
import StationPage from './pages/StationPage';
import { Mascot } from './art/Mascot';

const CertificatePage = lazy(() => import('./pages/CertificatePage'));
const Teacher = lazy(() => import('./teacher/Teacher'));

function Header() {
  const { profile } = useStore();
  const loc = useLocation();
  const inTeacher = loc.pathname.startsWith('/teacher');
  return (
    <header className="sticky top-0 z-30 border-b border-gold-200/60 bg-ivory-100/80 backdrop-blur-md dark:border-emerald-800 dark:bg-emerald-950/80 print:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <SchoolBadge />
        <div className="flex items-center gap-2">
          {profile && !inTeacher && (
            <Link
              to="/map"
              className="hidden items-center gap-2 rounded-2xl bg-white/70 px-3 py-2 font-display text-sm font-bold text-emerald-800 shadow-sm sm:flex dark:bg-emerald-800 dark:text-ivory-100"
            >
              <span>👧 {profile.name}</span>
              <span className="chip">⭐ {profile.points}</span>
            </Link>
          )}
          {!inTeacher && (
            <Link to="/teacher" className="rounded-2xl px-3 py-2 text-sm font-bold text-emerald-700/80 hover:bg-white/60 dark:text-emerald-200/80 dark:hover:bg-emerald-800">
              لوحة المعلمة
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function Loading() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="text-center">
        <Mascot size={120} mood="think" />
        <p className="mt-2 font-display font-bold text-emerald-700 dark:text-gold-200">لحظة من فضلكِ…</p>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  const { config } = useStore();
  return (
    <div className="bg-arabesque min-h-dvh">
      <Header />
      <Suspense fallback={<Loading />}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/station/:id" element={<StationPage />} />
            <Route path="/certificate" element={<CertificatePage />} />
            <Route path="/teacher/*" element={<Teacher />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </Suspense>
      <footer className="pb-6 text-center text-xs font-bold text-emerald-800/60 dark:text-emerald-200/50 print:hidden">
        {config.settings.festivalTitle} · {config.settings.schoolName} · إعداد وتنفيذ المعلمة: {config.settings.teacherName} · مديرة
        المدرسة: {config.settings.principalName}
      </footer>
    </div>
  );
}
