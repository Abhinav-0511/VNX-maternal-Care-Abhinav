import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, UserRole } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = async (email: string, password: string, role: UserRole) => {
    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, role }),
      });

      const data = await res.json();
      console.log('LOGIN RESPONSE =>', data); // keep for now

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Login failed');
      }

      /* ================= ADMIN ================= */
      if (data.role === 'admin') {
        setUser({
          id: 'admin',
          name: 'Admin',
          email: email,
          role: 'admin',
        });
        return;
      }

      /* ================= DOCTOR / PATIENT ================= */
      if (!data.user) {
        throw new Error('User object missing in login response');
      }

      const realId = data.user._id || data.user.id;

      if (!realId) {
        console.error('USER OBJECT =>', data.user);
        throw new Error('User ID missing in login response');
      }

      setUser({
        id: realId,              // ✅ works for both _id and id
        name: data.user.name,
        email: data.user.email,
        role: data.role,
      });

    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
  };

  const updateUser = (updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;

      const next = { ...prev, ...updates };
      const changed = Object.keys(updates).some(
        (key) => prev[key as keyof User] !== next[key as keyof User]
      );

      return changed ? next : prev;
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
