export interface User {
  id: string;
  email: string;
  password: string;
  selectedCategories: string[];
  createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateCategories: (categories: string[]) => void;
}

export const DEFAULT_CATEGORIES = [
  'Politics',
  'Economy',
  'Technology',
  'Science',
  'Sports',
  'Culture',
  'Health',
  'Education',
  'Environment',
  'Entertainment',
  'World News',
];
