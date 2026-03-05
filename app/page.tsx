'use client';

import { useAuth } from './auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        // User is logged in, check if they have categories
        if (user.selectedCategories.length > 0) {
          router.push('/dashboard');
        } else {
          router.push('/categories');
        }
      } else {
        // User is not logged in
        router.push('/login');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="text-center space-y-4">
        <div className="text-6xl animate-bounce">📰</div>
        <h1 className="text-4xl font-bold text-foreground">
          NewsFlow
        </h1>
        <p className="text-muted-foreground text-lg">
          Loading your personalized news feed...
        </p>
        <div className="flex justify-center gap-1 pt-4">
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
        </div>
      </div>
    </div>
  );
}
