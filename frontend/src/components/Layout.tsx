import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import type { UserRole } from '../types';

const ROLE_STYLES: Record<UserRole, { bg: string; accent: string; text: string; hover: string }> = {
  Administrador: {
    bg: 'bg-neutral-900',
    accent: 'bg-neutral-800',
    text: 'text-white',
    hover: 'hover:bg-neutral-700',
  },
  AnalistaRiesgo: {
    bg: 'bg-gray-700',
    accent: 'bg-gray-600',
    text: 'text-white',
    hover: 'hover:bg-gray-500',
  },
  AsesorComercial: {
    bg: 'bg-blue-800',
    accent: 'bg-blue-700',
    text: 'text-white',
    hover: 'hover:bg-blue-600',
  },
  Cliente: {
    bg: 'bg-slate-100',
    accent: 'bg-white',
    text: 'text-slate-800',
    hover: 'hover:bg-slate-200',
  },
};

const ROLE_LABELS: Record<UserRole, string> = {
  Administrador: 'Administrador',
  AnalistaRiesgo: 'Analista de Riesgo',
  AsesorComercial: 'Asesor Comercial',
  Cliente: 'Cliente',
};

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const styles = ROLE_STYLES[user?.role || 'Cliente'];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const canManageClients = ['Administrador', 'AnalistaRiesgo', 'AsesorComercial'].includes(user?.role || '');
  const canSeeClients = canManageClients || user?.role === 'Cliente';

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside
        className={`${styles.bg} ${styles.text} w-full md:w-64 md:min-h-screen md:max-h-screen p-4 flex flex-col`}
      >
        <div className="mb-6 flex flex-col items-center gap-3 shrink-0">
          <Logo size={56} />
          <h1 className="text-lg font-bold truncate text-center">Sistema Préstamos Personales</h1>
        </div>
        <nav className="flex-1 min-h-0 space-y-1 overflow-y-auto shrink">
          <Link
            to="/"
            className={`block px-3 py-2 rounded ${styles.hover} ${
              location.pathname === '/' ? styles.accent : ''
            }`}
          >
            Dashboard
          </Link>
          {canSeeClients && (
            <Link
              to="/clients"
              className={`block px-3 py-2 rounded ${styles.hover} ${
                location.pathname.startsWith('/clients') ? styles.accent : ''
              }`}
            >
              {user?.role === 'Cliente' ? 'Mi perfil' : 'Clientes'}
            </Link>
          )}
          <Link
            to="/loans"
            className={`block px-3 py-2 rounded ${styles.hover} ${
              location.pathname.startsWith('/loans') ? styles.accent : ''
            }`}
          >
            Préstamos
          </Link>
        </nav>
        <div className={`mt-auto pt-4 shrink-0 border-t ${user?.role === 'Cliente' ? 'border-slate-300' : 'border-white/20'} bg-inherit`}>
          <p className="text-sm opacity-80 truncate">{user?.nombre}</p>
          <p className="text-xs opacity-60">{ROLE_LABELS[user?.role || 'Cliente']}</p>
          <button
            onClick={handleLogout}
            className={`mt-2 w-full px-3 py-2.5 rounded ${styles.hover} text-sm font-medium`}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-6 bg-slate-50 overflow-auto">
        {children}
      </main>
    </div>
  );
}
