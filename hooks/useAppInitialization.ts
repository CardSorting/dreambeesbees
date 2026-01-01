
import { useState, useEffect } from 'react';
import { AppState } from '../types';
import { initDB } from '../services/storageService';

export const useAppInitialization = () => {
  const [initialAppState, setInitialAppState] = useState<AppState>(AppState.INPUT);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        await initDB(); // Initialize IndexedDB
        // For Gemini 3 Flash and current non-image tasks, 
        // we skip the key selection modal and go directly to input.
        setInitialAppState(AppState.INPUT);
      } catch (e) {
        console.error("Failed to initialize app", e);
        setInitialAppState(AppState.INPUT); 
      } finally {
        setIsInitialized(true);
      }
    };
    init();
  }, []);

  return { initialAppState, isInitialized };
};
