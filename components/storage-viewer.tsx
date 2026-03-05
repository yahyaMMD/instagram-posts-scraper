'use client';

import { useEffect, useState } from 'react';

interface StorageData {
  [key: string]: any;
}

export function StorageViewer() {
  const [storage, setStorage] = useState<StorageData>({});
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const data: StorageData = {};
    
    // Get all localStorage items
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        try {
          data[key] = JSON.parse(value || '');
        } catch {
          data[key] = value;
        }
      }
    }
    
    setStorage(data);
  }, []);

  if (!isMounted) return null;

  const isEmpty = Object.keys(storage).length === 0;

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-card border border-border rounded-2xl shadow-2xl p-8">
          <div className="flex items-center gap-3 mb-8">
            <div className="text-3xl">📰</div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">localStorage Data</h1>
              <p className="text-muted-foreground text-sm">All stored data for NewsFlow</p>
            </div>
          </div>

          {isEmpty ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No data stored yet</p>
              <p className="text-xs text-muted-foreground">Sign up or log in to see stored user and category data</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(storage).map(([key, value]) => (
                <div key={key} className="bg-secondary border border-border rounded-xl p-6">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-foreground font-mono break-all">
                      {key}
                    </h2>
                  </div>
                  <div className="bg-background border border-border rounded-lg p-4 overflow-x-auto">
                    <pre className="text-sm text-muted-foreground font-mono whitespace-pre-wrap break-words">
                      {typeof value === 'object' 
                        ? JSON.stringify(value, null, 2) 
                        : String(value)
                      }
                    </pre>
                  </div>
                </div>
              ))}

              <div className="p-4 bg-accent/10 border border-accent/20 rounded-xl">
                <p className="text-sm text-muted-foreground">
                  Total items stored: <span className="font-bold text-accent">{Object.keys(storage).length}</span>
                </p>
              </div>

              <button
                onClick={() => {
                  localStorage.clear();
                  setStorage({});
                }}
                className="w-full px-4 py-3 bg-destructive/10 hover:bg-destructive/20 text-destructive font-semibold rounded-xl transition-all duration-200"
              >
                Clear All Storage
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          This page shows all data stored in your browser's localStorage for development purposes
        </p>
      </div>
    </div>
  );
}
