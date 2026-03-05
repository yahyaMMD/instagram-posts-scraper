import { User } from './types';

const USERS_STORAGE_KEY = 'news_app_users';
const CURRENT_USER_KEY = 'news_app_current_user';

// Simple hash function (not cryptographically secure, for demo purposes)
// In production, use proper password hashing on the backend
function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16);
}

export function getStoredUsers(): User[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(USERS_STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function saveUsers(users: User[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export function findUserByEmail(email: string): User | undefined {
  const users = getStoredUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(email: string, password: string): User {
  return {
    id: Math.random().toString(36).substring(2, 11),
    email: email.toLowerCase(),
    password: hashPassword(password),
    selectedCategories: [],
    createdAt: new Date().toISOString(),
  };
}

export function validatePassword(email: string, password: string): boolean {
  const user = findUserByEmail(email);
  if (!user) return false;
  return user.password === hashPassword(password);
}

export function setCurrentUser(user: User | null): void {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(CURRENT_USER_KEY);
  return stored ? JSON.parse(stored) : null;
}

export function updateUserCategories(userId: string, categories: string[]): User | null {
  const users = getStoredUsers();
  const userIndex = users.findIndex((u) => u.id === userId);
  
  if (userIndex === -1) return null;
  
  users[userIndex].selectedCategories = categories;
  saveUsers(users);
  
  // Update current user in storage
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.id === userId) {
    const updatedUser = users[userIndex];
    setCurrentUser(updatedUser);
  }
  
  return users[userIndex];
}
