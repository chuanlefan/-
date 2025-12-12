import { Vector3 } from 'three';

export enum AppState {
  TREE = 'TREE',
  SCATTER = 'SCATTER',
  ZOOM = 'ZOOM',
}

export interface PhotoData {
  id: string;
  url: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export interface HandGestureStatus {
  isHandDetected: boolean;
  gesture: 'OPEN' | 'CLOSED' | 'UNKNOWN';
}

export interface ParticleData {
  initialPos: Vector3;
  targetPos: Vector3;
  color: string;
  type: 'sphere' | 'cube' | 'capsule';
  scale: number;
  speed: number;
  offset: number;
}