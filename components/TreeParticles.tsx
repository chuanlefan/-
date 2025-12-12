import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AppState } from '../types';

interface TreeParticlesProps {
  appState: AppState;
}

const COUNT = 600;
const GOLD_COLOR = new THREE.Color('#FFD700');
const RED_COLOR = new THREE.Color('#C41E3A');
const GREEN_COLOR = new THREE.Color('#2F5A3B');

export const TreeParticles: React.FC<TreeParticlesProps> = ({ appState }) => {
  // Instanced Meshes for performance
  const spheresRef = useRef<THREE.InstancedMesh>(null);
  const cubesRef = useRef<THREE.InstancedMesh>(null);
  const capsulesRef = useRef<THREE.InstancedMesh>(null);

  // Data for each particle
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < COUNT; i++) {
      // Tree Shape Calculation (Cone Spiral)
      const t = i / COUNT;
      const angle = i * 2.39996; // Golden angle approx
      const height = (1 - t) * 12 - 6; // -6 to 6
      const radius = t * 4.5;
      
      const treePos = new THREE.Vector3(
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius
      );

      // Scatter Shape Calculation (Random Sphere)
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 8 + Math.random() * 8; // 8 to 16 radius
      const scatterPos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );

      // Add some noise to scatter
      scatterPos.add(new THREE.Vector3((Math.random()-0.5)*5, (Math.random()-0.5)*5, (Math.random()-0.5)*5));

      // Type and Color
      const rand = Math.random();
      let type: 'sphere' | 'cube' | 'capsule' = 'sphere';
      let color = GOLD_COLOR;
      
      if (rand > 0.75) {
        type = 'cube';
        color = GREEN_COLOR;
      } else if (rand > 0.60) {
        type = 'capsule';
        color = RED_COLOR;
      }

      temp.push({
        treePos,
        scatterPos,
        currentPos: treePos.clone(),
        type,
        color,
        scale: Math.random() * 0.2 + 0.1,
        speed: Math.random() * 0.02 + 0.01,
        rotationOffset: Math.random() * Math.PI,
        wobble: Math.random() * 0.1
      });
    }
    return temp;
  }, []);

  const dummy = new THREE.Object3D();
  const targetFactor = useRef(0); // 0 = Tree, 1 = Scatter

  useFrame((state) => {
    // Determine target factor based on state
    const target = appState === AppState.SCATTER || appState === AppState.ZOOM ? 1 : 0;
    
    // Smooth interpolation for global state
    targetFactor.current = THREE.MathUtils.lerp(targetFactor.current, target, 0.05);

    let sphereIdx = 0;
    let cubeIdx = 0;
    let capsuleIdx = 0;

    const time = state.clock.getElapsedTime();

    particles.forEach((p, i) => {
      // Interpolate position
      p.currentPos.lerpVectors(p.treePos, p.scatterPos, targetFactor.current);

      // Add floating noise
      const floatX = Math.sin(time * p.speed + p.rotationOffset) * (targetFactor.current * 0.5 + 0.1);
      const floatY = Math.cos(time * p.speed * 1.5 + p.rotationOffset) * (targetFactor.current * 0.5 + 0.1);
      
      dummy.position.copy(p.currentPos).add(new THREE.Vector3(floatX, floatY, 0));
      
      // Rotate
      dummy.rotation.set(
        p.rotationOffset + time * p.speed,
        p.rotationOffset + time * p.speed,
        p.rotationOffset
      );
      
      // Scale (pulse slightly)
      const s = p.scale * (1 + Math.sin(time * 2 + i) * 0.1);
      dummy.scale.set(s, s, s);
      
      if (p.type === 'capsule') {
          // Make candy canes longer
           dummy.scale.set(s * 0.5, s * 2.5, s * 0.5);
      }

      dummy.updateMatrix();

      if (p.type === 'sphere' && spheresRef.current) {
        spheresRef.current.setMatrixAt(sphereIdx++, dummy.matrix);
      } else if (p.type === 'cube' && cubesRef.current) {
        cubesRef.current.setMatrixAt(cubeIdx++, dummy.matrix);
      } else if (p.type === 'capsule' && capsulesRef.current) {
        capsulesRef.current.setMatrixAt(capsuleIdx++, dummy.matrix);
      }
    });

    if (spheresRef.current) spheresRef.current.instanceMatrix.needsUpdate = true;
    if (cubesRef.current) cubesRef.current.instanceMatrix.needsUpdate = true;
    if (capsulesRef.current) capsulesRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Shiny Gold Spheres */}
      <instancedMesh ref={spheresRef} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
            color="#FFD700" 
            metalness={0.9} 
            roughness={0.1} 
            emissive="#FFD700"
            emissiveIntensity={0.2}
        />
      </instancedMesh>

      {/* Matte Green Cubes (Presents/Ornaments) */}
      <instancedMesh ref={cubesRef} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
            color="#2F5A3B" 
            metalness={0.1} 
            roughness={0.8}
        />
      </instancedMesh>

      {/* Red Sticks/Candy Canes */}
      <instancedMesh ref={capsulesRef} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        <capsuleGeometry args={[1, 1, 4, 8]} />
        <meshStandardMaterial 
            color="#C41E3A" 
            metalness={0.3} 
            roughness={0.4}
            emissive="#500000"
            emissiveIntensity={0.2}
        />
      </instancedMesh>
    </group>
  );
};