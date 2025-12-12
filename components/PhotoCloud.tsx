import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Image, Text } from '@react-three/drei';
import * as THREE from 'three';
import { AppState, PhotoData } from '../types';

interface PhotoCloudProps {
  photos: PhotoData[];
  appState: AppState;
  onPhotoClick: (id: string) => void;
  activePhotoId: string | null;
}

export const PhotoCloud: React.FC<PhotoCloudProps> = ({ photos, appState, onPhotoClick, activePhotoId }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  // Ref to store interpolated positions
  const springRefs = useRef<{[key: string]: { pos: THREE.Vector3, scale: number } }>({});

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    photos.forEach((photo, i) => {
      // Initialize refs if needed
      if (!springRefs.current[photo.id]) {
        springRefs.current[photo.id] = {
            pos: new THREE.Vector3(...photo.position),
            scale: 1
        };
      }
      
      const current = springRefs.current[photo.id];
      const isZoomed = appState === AppState.ZOOM && activePhotoId === photo.id;
      
      // Calculate Target Position
      let targetPos = new THREE.Vector3(...photo.position);
      let targetScale = 1;
      let targetRot = new THREE.Euler(...photo.rotation);

      if (appState === AppState.TREE) {
         // In tree mode, photos should spiral too, but slightly outside the main bulk
         const t = (i / (photos.length || 1));
         const angle = t * Math.PI * 4;
         const y = (t * 10) - 5;
         const r = 5.5 - (y/3); 
         targetPos.set(Math.cos(angle)*r, y, Math.sin(angle)*r);
         targetScale = 1.5;
         // Face outward
         targetRot.set(0, -angle, 0); 
      } else if (appState === AppState.SCATTER) {
         // Already initialized random pos passed in props, maintain drift
         const time = state.clock.getElapsedTime();
         targetPos.y += Math.sin(time + i) * 0.005; 
         targetScale = 2;
         // Slowly rotate to face camera or drift
         targetRot.set(0, 0, 0); // Billboard handles looking at camera mostly
      }

      if (isZoomed) {
          // Center of screen, close to camera
          targetPos.set(0, 0, 4);
          targetScale = 6; // Big zoom
          targetRot.set(0,0,0);
      } else if (appState === AppState.ZOOM && !isZoomed) {
          // Push others back/fade
          targetScale = 0; // Hide others
      }

      // Interpolate
      const speed = isZoomed ? 4 : 2;
      current.pos.lerp(targetPos, delta * speed);
      current.scale = THREE.MathUtils.lerp(current.scale, targetScale, delta * speed);

      // Apply to object
      const obj = groupRef.current.children.find(c => c.userData.id === photo.id);
      if (obj) {
        obj.position.copy(current.pos);
        obj.scale.setScalar(current.scale);
        // Look at camera if scattered or zoomed, otherwise follow spiral
        if (appState !== AppState.TREE || isZoomed) {
            obj.lookAt(state.camera.position);
        } else {
             obj.rotation.copy(targetRot);
        }
      }
    });
  });

  return (
    <group ref={groupRef}>
      {photos.map((photo) => (
        <group key={photo.id} userData={{ id: photo.id }} position={photo.position} onClick={(e) => {
            e.stopPropagation();
            onPhotoClick(photo.id);
        }}>
           <Image 
              url={photo.url} 
              transparent 
              side={THREE.DoubleSide}
           />
           {/* Glow border simulated with a slightly larger plane behind? or just bloom picking up the white parts */}
        </group>
      ))}
    </group>
  );
};