import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandGestureStatus } from '../types';

interface HandControllerProps {
  onGestureUpdate: (status: HandGestureStatus) => void;
}

export const HandController: React.FC<HandControllerProps> = ({ onGestureUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const lastGestureRef = useRef<'OPEN' | 'CLOSED' | 'UNKNOWN'>('UNKNOWN');

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        
        setIsLoaded(true);
        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
      }
    };

    const startWebcam = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && videoRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, facingMode: 'user' }
          });
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener('loadeddata', predictWebcam);
        } catch (err) {
          console.error("Webcam access denied:", err);
        }
      }
    };

    const predictWebcam = () => {
      if (!handLandmarker || !videoRef.current) return;
      
      let startTimeMs = performance.now();
      if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
        const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
        
        if (result.landmarks && result.landmarks.length > 0) {
          const landmarks = result.landmarks[0];
          
          // Simple heuristic for Open vs Closed
          // Calculate distance between wrist (0) and finger tips (4, 8, 12, 16, 20)
          const wrist = landmarks[0];
          const tips = [4, 8, 12, 16, 20]; // Thumb, Index, Middle, Ring, Pinky
          
          let extendedFingers = 0;
          
          // Check if fingers are extended relative to PIP joints (knuckles)
          // Index
          if (landmarks[8].y < landmarks[6].y) extendedFingers++;
          // Middle
          if (landmarks[12].y < landmarks[10].y) extendedFingers++;
          // Ring
          if (landmarks[16].y < landmarks[14].y) extendedFingers++;
          // Pinky
          if (landmarks[20].y < landmarks[18].y) extendedFingers++;

          // Thumb logic is tricky, usually check x distance relative to wrist/knuckle depending on handedness
          // Simplified: If 3 or more fingers are up, it's OPEN. Else CLOSED.
          
          // Better geometric approach for "Fist":
          // Average distance from tips to wrist.
          const avgDistToWrist = tips.reduce((acc, idx) => {
            const dx = landmarks[idx].x - wrist.x;
            const dy = landmarks[idx].y - wrist.y;
            return acc + Math.sqrt(dx*dx + dy*dy);
          }, 0) / 5;

          // Thresholds need tuning based on normalized coordinates (0-1)
          // Closed fist is usually very compact (< 0.2 avg dist roughly)
          // Open hand is spread (> 0.3)
          
          const gesture = avgDistToWrist < 0.25 ? 'CLOSED' : 'OPEN';
          
          // Debounce slightly or just update
          if (lastGestureRef.current !== gesture) {
            lastGestureRef.current = gesture;
            onGestureUpdate({ isHandDetected: true, gesture });
          }
        } else {
            onGestureUpdate({ isHandDetected: false, gesture: 'UNKNOWN' });
        }
      }
      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    setupMediaPipe();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
         const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
         tracks.forEach(track => track.stop());
      }
      cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
    };
  }, [onGestureUpdate]);

  return (
    <div className="fixed bottom-4 right-4 w-32 h-24 rounded-lg overflow-hidden border-2 border-gold/30 shadow-lg z-50 bg-black/50 backdrop-blur-sm transition-opacity duration-500" style={{ opacity: isLoaded ? 1 : 0 }}>
      <video
        ref={videoRef}
        className="w-full h-full object-cover transform scale-x-[-1]" // Mirror
        autoPlay
        playsInline
        muted
      />
      <div className="absolute top-1 left-2 text-[10px] text-white font-mono bg-black/50 px-1 rounded">
        AI VISION
      </div>
    </div>
  );
};