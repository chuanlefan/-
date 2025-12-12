import React, { useState, useCallback, useEffect } from 'react';
import { Scene } from './components/Scene';
import { UIOverlay } from './components/UIOverlay';
import { HandController } from './components/HandController';
import { AppState, HandGestureStatus, PhotoData } from './types';
import * as THREE from 'three';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.TREE);
  const [gestureStatus, setGestureStatus] = useState<HandGestureStatus>({ isHandDetected: false, gesture: 'UNKNOWN' });
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);

  // Handle Gesture Updates
  const handleGestureUpdate = useCallback((status: HandGestureStatus) => {
    setGestureStatus(status);

    if (activePhotoId) {
        // If viewing a photo, gesture can exit zoom?
        if (status.gesture === 'CLOSED') {
           // Maybe don't auto-exit zoom with fist, keep it click-based or dedicated back button?
           // For now, let's keep Zoom isolated until user clicks background or another interaction.
           // Or simpler: Fist always forces Tree mode.
           setActivePhotoId(null);
           setAppState(AppState.TREE);
        }
        return; 
    }

    if (status.gesture === 'CLOSED') {
      setAppState(AppState.TREE);
    } else if (status.gesture === 'OPEN') {
      setAppState(AppState.SCATTER);
    }
  }, [activePhotoId]);

  // Handle File Uploads
  const handleUpload = useCallback((files: FileList) => {
    const newPhotos: PhotoData[] = Array.from(files).map((file) => {
      const url = URL.createObjectURL(file);
      // Random position for "Scatter" mode initialization
      const r = 8 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      
      return {
        id: Math.random().toString(36).substr(2, 9),
        url,
        position: [
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
        ] as [number, number, number],
        rotation: [0, 0, 0] as [number, number, number],
        scale: [1.5, 1.5, 1] as [number, number, number]
      };
    });

    setPhotos(prev => [...prev, ...newPhotos]);
    
    // Switch to scatter to show the new photos arriving
    setAppState(AppState.SCATTER);
  }, []);

  // Handle Click on Photo (Zoom)
  const handlePhotoClick = useCallback((id: string) => {
    if (activePhotoId === id) {
      // Unzoom
      setActivePhotoId(null);
      setAppState(AppState.SCATTER); // Return to scatter
    } else {
      setActivePhotoId(id);
      setAppState(AppState.ZOOM);
    }
  }, [activePhotoId]);

  // Handle Click on Background (Unzoom)
  // We pass this logic down or wrapper div
  
  return (
    <div className="relative w-full h-screen bg-black">
      
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0" onClick={() => {
        if (appState === AppState.ZOOM) {
            setActivePhotoId(null);
            setAppState(AppState.SCATTER);
        }
      }}>
        <Scene 
            appState={appState} 
            photos={photos} 
            onPhotoClick={handlePhotoClick}
            activePhotoId={activePhotoId}
        />
      </div>

      {/* UI Layer */}
      <UIOverlay 
        onUpload={handleUpload} 
        gestureStatus={gestureStatus.gesture}
        isHandDetected={gestureStatus.isHandDetected}
        photoCount={photos.length}
      />

      {/* Hand Tracking Logic (Invisible/PiP) */}
      <HandController onGestureUpdate={handleGestureUpdate} />
    </div>
  );
};

export default App;