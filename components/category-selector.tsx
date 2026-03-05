'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/auth-context';
import { DEFAULT_CATEGORIES } from '@/lib/types';

export function CategorySelector() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [customCategory, setCustomCategory] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { updateCategories } = useAuth();
  const router = useRouter();

  const allCategories = [...DEFAULT_CATEGORIES, ...customCategories];

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category]
    );
  };

  const handleAddCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customCategory.trim();
    
    if (!trimmed) {
      return;
    }

    if (customCategories.includes(trimmed)) {
      setCustomCategory('');
      return;
    }

    setCustomCategories((prev) => [...prev, trimmed]);
    setSelectedCategories((prev) => [...prev, trimmed]);
    setCustomCategory('');
  };

  const handleContinue = async () => {
    if (selectedCategories.length === 0) {
      alert('Please select at least one category');
      return;
    }

    setIsLoading(true);
    try {
      updateCategories(selectedCategories);
      router.push('/dashboard');
    } catch (error) {
      console.error('Error updating categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const removeCustomCategory = (category: string) => {
    setCustomCategories((prev) => prev.filter((c) => c !== category));
    setSelectedCategories((prev) => prev.filter((c) => c !== category));
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="w-full max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-3">Select Your Interests</h1>
          <p className="text-muted-foreground text-lg">
            Choose which news categories you'd like to see in your personalized feed
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-card border border-border rounded-2xl shadow-2xl p-8 space-y-8">
          {/* Popular Categories Section */}
          <div>
            <h2 className="text-xl font-bold text-foreground mb-6">Popular Categories</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {DEFAULT_CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => handleCategoryToggle(category)}
                  className={`px-4 py-3 rounded-xl font-semibold transition-all duration-200 border ${
                    selectedCategories.includes(category)
                      ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
                      : 'bg-secondary text-foreground border-border hover:border-primary/50 hover:bg-secondary/80'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-border"></div>

          {/* Custom Category Section */}
          <div>
            <h2 className="text-xl font-bold text-foreground mb-6">Add Custom Category</h2>
            <form onSubmit={handleAddCustomCategory} className="flex gap-3">
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g., Local News, Business..."
                className="flex-1 px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
              />
              <button
                type="submit"
                className="px-6 py-3 bg-accent hover:bg-accent/90 text-accent-foreground font-semibold rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-accent/20"
              >
                Add
              </button>
            </form>

            {/* Custom Categories Display */}
            {customCategories.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {customCategories.map((category) => (
                  <div
                    key={category}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
                      selectedCategories.includes(category)
                        ? 'bg-primary/20 text-primary border-primary/30'
                        : 'bg-secondary text-foreground border-border'
                    }`}
                  >
                    <span className="font-medium">{category}</span>
                    <button
                      onClick={() => removeCustomCategory(category)}
                      className="ml-1 hover:opacity-70 transition-opacity"
                      aria-label={`Remove ${category}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border"></div>

          {/* Selection Summary */}
          <div className="p-5 bg-accent/10 border border-accent/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Categories Selected
                </p>
                <p className="text-2xl font-bold text-primary mt-1">
                  {selectedCategories.length}
                </p>
              </div>
              {selectedCategories.length > 0 && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground mb-2">Your preferences:</p>
                  <div className="flex flex-wrap gap-2 justify-end max-w-xs">
                    {selectedCategories.slice(0, 3).map((cat) => (
                      <span
                        key={cat}
                        className="px-2 py-1 bg-primary/20 text-primary rounded text-xs font-medium"
                      >
                        {cat}
                      </span>
                    ))}
                    {selectedCategories.length > 3 && (
                      <span className="px-2 py-1 bg-primary/20 text-primary rounded text-xs font-medium">
                        +{selectedCategories.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Continue Button */}
          <button
            onClick={handleContinue}
            disabled={isLoading || selectedCategories.length === 0}
            className="w-full bg-primary hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground text-primary-foreground font-semibold py-4 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-primary/20 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></div>
                Setting up your feed...
              </span>
            ) : (
              'Continue to Dashboard'
            )}
          </button>
        </div>

        {/* Helper Text */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          You can always update your preferences later from your dashboard
        </p>
      </div>
    </div>
  );
}
