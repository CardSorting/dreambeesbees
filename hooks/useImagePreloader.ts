
import { useEffect, useRef } from 'react';
import { Story } from '../types';

export const useImagePreloader = (story: Story, currentPageIndex: number) => {
  // Preloader is intentionally disabled to conserve quota.
  // The application now displays the prompt description text in the card 
  // instead of generating images automatically.
  // Images will only be generated on-demand if the user attempts to export (which is handled by the export services).
  
  const storyRef = useRef(story);
  
  useEffect(() => {
    storyRef.current = story;
  }, [story]);
};
