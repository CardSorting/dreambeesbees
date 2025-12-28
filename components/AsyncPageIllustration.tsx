
import React from 'react';

interface AsyncPageIllustrationProps {
  pageIndex: number;
  imagePrompt: string;
  styleModifier: string;
  onImageLoaded: (base64Data: string) => void;
  cachedData?: string; // If we already have it in the story object
}

export const AsyncPageIllustration: React.FC<AsyncPageIllustrationProps> = ({ 
  pageIndex, 
  imagePrompt, 
  styleModifier,
  onImageLoaded,
  cachedData
}) => {
  // We no longer generate the image to save quota.
  // Instead, we display a beautifully formatted card showing the prompt and style.

  return (
    <div className="w-full h-full bg-stone-900 flex flex-col relative overflow-hidden group rounded-lg shadow-inner">
      <div className="absolute inset-0 bg-gradient-to-br from-stone-800 to-stone-950 opacity-100" />
      
      {/* Decorative Blueprint/Tech Lines */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle, #6366f1 1px, transparent 1px)', backgroundSize: '20px 20px' }} 
      />

      <div className="relative z-10 flex flex-col h-full p-8 md:p-12 overflow-y-auto custom-scrollbar">
        
        <div className="mb-8">
           <div className="flex items-center gap-2 mb-2">
             <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
             <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Visual Style</span>
           </div>
           <p className="text-stone-400 text-sm italic border-l-2 border-indigo-500/30 pl-4 py-1 leading-relaxed">
             {styleModifier}
           </p>
        </div>

        <div className="flex-1">
           <div className="flex items-center gap-2 mb-3">
             <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
             </svg>
             <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">Image Prompt</span>
           </div>
           <p className="text-stone-100 font-serif text-xl md:text-2xl leading-relaxed tracking-wide drop-shadow-md">
             {imagePrompt}
           </p>
        </div>

        <div className="mt-8 pt-6 border-t border-stone-800 flex justify-between items-center text-[10px] text-stone-600 font-mono uppercase">
           <span>Slide {pageIndex + 1}</span>
           <span>Gemini 3 Flash & Nano Banana</span>
        </div>

      </div>
    </div>
  );
};
