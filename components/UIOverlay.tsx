import React, { useRef } from 'react';

interface UIOverlayProps {
  onUpload: (files: FileList) => void;
  gestureStatus: string;
  isHandDetected: boolean;
  photoCount: number;
}

export const UIOverlay: React.FC<UIOverlayProps> = ({ onUpload, gestureStatus, isHandDetected, photoCount }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl md:text-6xl text-transparent bg-clip-text bg-gradient-to-r from-[#FFD700] via-[#FBF5B7] to-[#D4AF37] font-serif tracking-widest drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">
            LUMIÈRE NOËL
          </h1>
          <p className="text-[#C41E3A] font-light tracking-wider mt-2 text-sm md:text-base uppercase">
            A Gesture-Controlled Memory Tree
          </p>
        </div>

        <div className="pointer-events-auto">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="group relative px-6 py-2 bg-black/40 border border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black transition-all duration-300 rounded uppercase text-xs tracking-widest backdrop-blur-md"
          >
            Add Memories ({photoCount})
            <span className="absolute -inset-1 rounded blur opacity-20 bg-[#D4AF37] group-hover:opacity-40 transition-opacity"></span>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            multiple 
            className="hidden" 
          />
        </div>
      </div>

      {/* Instructions / Status */}
      <div className="self-center text-center">
         {!isHandDetected && (
            <div className="text-white/50 text-sm animate-pulse">
                Enable camera & show your hand
            </div>
         )}
      </div>

      {/* Footer Controls / Hint */}
      <div className="flex justify-between items-end text-white/80 font-light">
        <div className="space-y-2">
           <div className={`flex items-center space-x-3 transition-opacity duration-500 ${isHandDetected && gestureStatus === 'CLOSED' ? 'opacity-100 text-[#FFD700]' : 'opacity-40'}`}>
              <div className="w-8 h-8 border border-current rounded-full flex items-center justify-center">
                <div className="w-3 h-3 bg-current rounded-full"></div>
              </div>
              <span className="text-sm tracking-widest uppercase">Fist to Assemble</span>
           </div>
           
           <div className={`flex items-center space-x-3 transition-opacity duration-500 ${isHandDetected && gestureStatus === 'OPEN' ? 'opacity-100 text-[#FFD700]' : 'opacity-40'}`}>
              <div className="w-8 h-8 border border-current rounded-full flex items-center justify-center">
                 <div className="w-6 h-1 bg-current rounded-full transform rotate-45"></div>
                 <div className="w-6 h-1 bg-current rounded-full transform -rotate-45 absolute"></div>
              </div>
              <span className="text-sm tracking-widest uppercase">Open to Scatter</span>
           </div>
        </div>
        
        <div className="text-right">
             <p className="text-xs text-white/30 uppercase tracking-widest">
                 Powered by Gemini & MediaPipe
             </p>
        </div>
      </div>
    </div>
  );
};