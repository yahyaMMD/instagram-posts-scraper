'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  getStoredUsers,
  findUserByEmail,
  createUser,
  saveUsers,
  validatePassword,
  setCurrentUser,
  getCurrentUser,
  updateUserCategories,
} from '@/lib/auth';
import { User, AuthContextType } from '@/lib/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state and seed data on mount
  useEffect(() => {
    setIsLoading(true);
    
    // Check if users exist in localStorage, if not seed default users
    let users = getStoredUsers();
    if (users.length === 0) {
      const defaultUsers: User[] = [
        createUser('test@example.com', 'password123'),
        createUser('demo@example.com', 'password123'),
      ];
      saveUsers(defaultUsers);
    }

    // Restore current user session
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      if (!validatePassword(email, password)) {
        throw new Error('Invalid email or password');
      }

      const user = findUserByEmail(email);
      if (!user) {
        throw new Error('User not found');
      }

      setCurrentUser(user);
      setUser(user);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      if (findUserByEmail(email)) {
        throw new Error('Email already registered');
      }

      const newUser = createUser(email, password);
      const users = getStoredUsers();
      users.push(newUser);
      saveUsers(users);

      setCurrentUser(newUser);
      setUser(newUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setUser(null);
  };

  const updateCategories = (categories: string[]) => {
    if (!user) return;
    const updatedUser = updateUserCategories(user.id, categories);
    if (updatedUser) {
      setUser(updatedUser);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    signup,
    logout,
    updateCategories,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
