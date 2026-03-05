import { Dashboard } from '@/components/dashboard';
import { ProtectedRoute } from '@/app/protected-route';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard - NewsFlow',
  description: 'Your personalized news feed dashboard',
};

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
