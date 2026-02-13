import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import type { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    const fetchUser = (retry = false) => {
      api.auth
        .me()
        .then((u) => {
          setUser({
            id: u.id,
            email: u.email,
            role: u.role as UserRole,
            nombre: u.nombre,
            clienteId: u.clienteId,
          });
          setLoading(false);
        })
        .catch(() => {
          if (retry) {
            localStorage.removeItem('token');
            setLoading(false);
          } else {
            setTimeout(() => fetchUser(true), 500);
          }
        });
    };
    fetchUser();
  }, []);

  const login = async (email: string, password: string) => {
    const { token, user: u } = await api.auth.login(email, password);
    localStorage.setItem('token', token);
    setUser({
      id: u.id,
      email: u.email,
      role: u.role as UserRole,
      nombre: u.nombre,
      clienteId: u.clienteId,
    });
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
