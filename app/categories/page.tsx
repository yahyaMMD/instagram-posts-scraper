import { CategorySelector } from '@/components/category-selector';
import { ProtectedRoute } from '@/app/protected-route';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Select Interests - NewsFlow',
  description: 'Choose your preferred news categories',
};

export default function CategoriesPage() {
  return (
    <ProtectedRoute>
      <CategorySelector />
    </ProtectedRoute>
  );
}
