import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { TreeParticles } from './TreeParticles';
import { PhotoCloud } from './PhotoCloud';
import { AppState, PhotoData } from '../types';
import * as THREE from 'three';

interface SceneProps {
  appState: AppState;
  photos: PhotoData[];
  onPhotoClick: (id: string) => void;
  activePhotoId: string | null;
}

const CameraRig: React.FC<{ appState: AppState }> = ({ appState }) => {
    useFrame((state, delta) => {
        // Subtle camera movement
        const t = state.clock.getElapsedTime();
        const mouseX = (state.pointer.x * Math.PI) / 10;
        const mouseY = (state.pointer.y * Math.PI) / 10;
        
        let targetPos = new THREE.Vector3(0, 0, 14);

        if (appState === AppState.ZOOM) {
             targetPos.set(0, 0, 10); // Closer for zoom
             // Kill mouse rotation impact during zoom for stability
             state.camera.position.lerp(targetPos, delta * 2);
             state.camera.lookAt(0,0,0);
        } else {
            // General orbital float
            state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, Math.sin(t * 0.2) * 2 + mouseX * 5, delta);
            state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, Math.cos(t * 0.15) * 2 + mouseY * 2, delta);
            state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, 14 + Math.cos(t * 0.2), delta);
            state.camera.lookAt(0, 0, 0);
        }
    });
    return null;
}

export const Scene: React.FC<SceneProps> = ({ appState, photos, onPhotoClick, activePhotoId }) => {
  return (
    <Canvas 
      camera={{ position: [0, 0, 14], fov: 45 }}
      dpr={[1, 2]} // Optimize pixel ratio
      gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
    >
      <color attach="background" args={['#050505']} />
      
      {/* Dynamic Lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#FFD700" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#C41E3A" />
      <spotLight position={[0, 15, 0]} angle={0.5} penumbra={1} intensity={2} color="#fff" castShadow />

      {/* Environment for Reflections */}
      <Environment preset="city" />

      {/* World Background Elements */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={200} scale={12} size={2} speed={0.4} opacity={0.5} color="#FFD700" />

      <CameraRig appState={appState} />

      {/* Content */}
      <TreeParticles appState={appState} />
      <PhotoCloud 
        photos={photos} 
        appState={appState} 
        onPhotoClick={onPhotoClick}
        activePhotoId={activePhotoId}
      />

      {/* Cinematic Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom luminanceThreshold={0.5} mipmapBlur intensity={1.5} radius={0.6} color="#FFD700" />
        <Noise opacity={0.02} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
      
      {/* Allow manual control override if user wants to look around, but disable zoom to keep scale */}
      <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 1.5} minPolarAngle={Math.PI / 3} />
    </Canvas>
  );
};