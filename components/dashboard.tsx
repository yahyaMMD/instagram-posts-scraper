'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/auth-context';

export function Dashboard() {
  const { user, logout, updateCategories } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleEditCategories = () => {
    router.push('/categories');
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="text-3xl">📰</div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">NewsFlow</h1>
              <p className="text-xs text-muted-foreground">
                Personalized news just for you
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-destructive/10 hover:bg-destructive/20 text-destructive font-semibold rounded-xl transition-all duration-200"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Welcome Card */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-lg">
          <h2 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {user.email.split('@')[0]}!
          </h2>
          <p className="text-muted-foreground">
            Your personalized news feed is ready. Explore stories in {user.selectedCategories.length} category
            {user.selectedCategories.length !== 1 ? 'ies' : ''}.
          </p>
        </div>

        {/* Selected Categories Section */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-lg">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Your Interests
              </h2>
              <p className="text-muted-foreground">
                Topics you're following
              </p>
            </div>
            <button
              onClick={handleEditCategories}
              className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-primary/20"
            >
              Edit
            </button>
          </div>

          {user.selectedCategories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.selectedCategories.map((category) => (
                <div
                  key={category}
                  className="bg-secondary border border-border rounded-xl p-5 hover:border-primary/50 transition-all"
                >
                  <h3 className="font-semibold text-foreground text-lg">
                    {category}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-3">
                    Latest articles and updates
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-foreground font-semibold mb-2">
                No categories selected yet
              </p>
              <p className="text-muted-foreground mb-6">
                Start by choosing your interests to personalize your feed
              </p>
              <button
                onClick={handleEditCategories}
                className="px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-primary/20"
              >
                Select Categories
              </button>
            </div>
          )}
        </div>

        {/* News Feed Placeholder */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-lg">
          <h2 className="text-2xl font-bold text-foreground mb-8">
            Your Personalized Feed
          </h2>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-secondary border border-border rounded-xl p-6 hover:border-primary/50 hover:shadow-md transition-all"
              >
                <div className="flex gap-4">
                  <div className="w-24 h-24 bg-muted rounded-lg flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="h-5 bg-muted rounded-lg w-3/4 mb-3"></div>
                    <div className="h-4 bg-muted rounded-lg w-full mb-2"></div>
                    <div className="h-4 bg-muted rounded-lg w-5/6 mb-3"></div>
                    <div className="flex gap-2">
                      <span className="text-xs px-2 py-1 bg-muted rounded-md text-muted-foreground">
                        Politics
                      </span>
                      <span className="text-xs text-muted-foreground">
                        2 hours ago
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-accent/10 border border-accent/20 rounded-xl text-center">
            <p className="text-sm text-muted-foreground">
              News articles will appear here based on your selected categories. API integration coming soon!
            </p>
          </div>
        </div>

        {/* User Info Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Email
            </p>
            <p className="text-foreground font-semibold break-all">{user.email}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Member Since
            </p>
            <p className="text-foreground font-semibold">
              {new Date(user.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Following
            </p>
            <p className="text-3xl font-bold text-primary">
              {user.selectedCategories.length}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              categor{user.selectedCategories.length !== 1 ? 'ies' : 'y'}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
