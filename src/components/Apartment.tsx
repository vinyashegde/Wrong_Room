import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audio } from '../utils/audio';

interface ApartmentProps {
  activeAnomalyId: string | 'none';
  onSanityDamage: (amount: number) => void;
}

export const Apartment: React.FC<ApartmentProps> = ({ activeAnomalyId, onSanityDamage }) => {
  // References for clock hands
  const clockSecondHandRef = useRef<THREE.Mesh>(null);
  const clockMinuteHandRef = useRef<THREE.Mesh>(null);

  // References for ceiling fan blades
  const fanBladesRef = useRef<THREE.Group>(null);

  // Reference for closet door rotation
  const closetDoorLeftRef = useRef<THREE.Mesh>(null);
  const closetDoorRightRef = useRef<THREE.Mesh>(null);

  // Reference for kitchen cabinet door
  const kitchenCabinetDoorRef = useRef<THREE.Mesh>(null);

  // Texture refs
  const [paintingTextureNormal, setPaintingTextureNormal] = useState<THREE.CanvasTexture | null>(null);
  const [paintingTextureCreepy, setPaintingTextureCreepy] = useState<THREE.CanvasTexture | null>(null);
  const [windowTextureNormal, setWindowTextureNormal] = useState<THREE.CanvasTexture | null>(null);
  const [windowTextureCreepy, setWindowTextureCreepy] = useState<THREE.CanvasTexture | null>(null);
  const [tvStaticTexture, setTvStaticTexture] = useState<THREE.CanvasTexture | null>(null);
  const [woodFloorTexture, setWoodFloorTexture] = useState<THREE.CanvasTexture | null>(null);
  const [kitchenTileTexture, setKitchenTileTexture] = useState<THREE.CanvasTexture | null>(null);
  const [wallPaperTexture, setWallPaperTexture] = useState<THREE.CanvasTexture | null>(null);
  const [rugTexture, setRugTexture] = useState<THREE.CanvasTexture | null>(null);
  const [furnitureWoodTexture, setFurnitureWoodTexture] = useState<THREE.CanvasTexture | null>(null);

  // TV canvas & context
  const tvCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tvCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Sound triggering states
  const prevTvState = useRef<boolean>(false);
  const prevClockState = useRef<boolean>(false);

  // Generate procedural textures on mount
  useEffect(() => {
    // 1. Wall Painting - Normal (Landscape)
    const paintCanvasNormal = document.createElement('canvas');
    paintCanvasNormal.width = 256;
    paintCanvasNormal.height = 256;
    const ctxPN = paintCanvasNormal.getContext('2d');
    if (ctxPN) {
      // Sky
      ctxPN.fillStyle = '#87CEEB';
      ctxPN.fillRect(0, 0, 256, 256);
      // Sun
      ctxPN.fillStyle = '#FFA500';
      ctxPN.beginPath();
      ctxPN.arc(190, 70, 25, 0, Math.PI * 2);
      ctxPN.fill();
      // Hills
      ctxPN.fillStyle = '#228B22';
      ctxPN.beginPath();
      ctxPN.moveTo(0, 256);
      ctxPN.quadraticCurveTo(80, 150, 160, 200);
      ctxPN.quadraticCurveTo(210, 180, 256, 256);
      ctxPN.fill();
      // Tree
      ctxPN.fillStyle = '#8B4513';
      ctxPN.fillRect(60, 160, 10, 50);
      ctxPN.fillStyle = '#006400';
      ctxPN.beginPath();
      ctxPN.arc(65, 140, 25, 0, Math.PI * 2);
      ctxPN.fill();
    }
    const texPN = new THREE.CanvasTexture(paintCanvasNormal);
    setPaintingTextureNormal(texPN);

    // 2. Wall Painting - Creepy (Dystopian eyes)
    const paintCanvasCreepy = document.createElement('canvas');
    paintCanvasCreepy.width = 256;
    paintCanvasCreepy.height = 256;
    const ctxPC = paintCanvasCreepy.getContext('2d');
    if (ctxPC) {
      // Dark red background
      ctxPC.fillStyle = '#300000';
      ctxPC.fillRect(0, 0, 256, 256);
      // Creepy dead tree
      ctxPC.strokeStyle = '#000000';
      ctxPC.lineWidth = 4;
      ctxPC.beginPath();
      ctxPC.moveTo(128, 256);
      ctxPC.lineTo(128, 120);
      ctxPC.lineTo(90, 80);
      ctxPC.moveTo(128, 150);
      ctxPC.lineTo(170, 100);
      ctxPC.stroke();
      // Giant red/yellow eyes
      ctxPC.fillStyle = '#ffcc00';
      // Left eye
      ctxPC.beginPath();
      ctxPC.ellipse(80, 90, 20, 10, 0, 0, Math.PI * 2);
      ctxPC.fill();
      ctxPC.fillStyle = '#ff0000';
      ctxPC.beginPath();
      ctxPC.arc(80, 90, 6, 0, Math.PI * 2);
      ctxPC.fill();

      // Right eye
      ctxPC.fillStyle = '#ffcc00';
      ctxPC.beginPath();
      ctxPC.ellipse(176, 90, 20, 10, 0, 0, Math.PI * 2);
      ctxPC.fill();
      ctxPC.fillStyle = '#ff0000';
      ctxPC.beginPath();
      ctxPC.arc(176, 90, 6, 0, Math.PI * 2);
      ctxPC.fill();
      
      // Dripping paint
      ctxPC.fillStyle = '#8b0000';
      ctxPC.fillRect(40, 200, 6, 30);
      ctxPC.fillRect(190, 180, 4, 45);
    }
    const texPC = new THREE.CanvasTexture(paintCanvasCreepy);
    setPaintingTextureCreepy(texPC);

    // 3. Window View - Normal (City Skyline)
    const winCanvasNormal = document.createElement('canvas');
    winCanvasNormal.width = 512;
    winCanvasNormal.height = 256;
    const ctxWN = winCanvasNormal.getContext('2d');
    if (ctxWN) {
      // Night Sky
      ctxWN.fillStyle = '#05070f';
      ctxWN.fillRect(0, 0, 512, 256);
      // Draw stars
      ctxWN.fillStyle = '#ffffff';
      for (let i = 0; i < 30; i++) {
        ctxWN.fillRect(Math.random() * 512, Math.random() * 150, 1.5, 1.5);
      }
      // Skyline buildings
      ctxWN.fillStyle = '#0c0e17';
      const buildingWidths = [60, 80, 50, 70, 90, 60, 80];
      let currentX = 0;
      buildingWidths.forEach((width, index) => {
        const height = 100 + Math.sin(index) * 40 + Math.random() * 20;
        ctxWN.fillRect(currentX, 256 - height, width, height);
        // Windows
        ctxWN.fillStyle = 'rgba(255, 235, 150, 0.4)';
        for (let wy = 256 - height + 15; wy < 240; wy += 25) {
          for (let wx = currentX + 10; wx < currentX + width - 10; wx += 15) {
            if (Math.random() > 0.3) {
              ctxWN.fillRect(wx, wy, 4, 6);
            }
          }
        }
        ctxWN.fillStyle = '#0c0e17';
        currentX += width - 5;
      });
    }
    const texWN = new THREE.CanvasTexture(winCanvasNormal);
    setWindowTextureNormal(texWN);

    // 4. Window View - Creepy Blood Sky with Eye
    const winCanvasCreepy = document.createElement('canvas');
    winCanvasCreepy.width = 512;
    winCanvasCreepy.height = 256;
    const ctxWC = winCanvasCreepy.getContext('2d');
    if (ctxWC) {
      // Blood red background
      ctxWC.fillStyle = '#200000';
      ctxWC.fillRect(0, 0, 512, 256);
      // Dark red veins
      ctxWC.strokeStyle = '#600000';
      ctxWC.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        ctxWC.beginPath();
        ctxWC.moveTo(Math.random() * 512, 0);
        ctxWC.bezierCurveTo(Math.random() * 512, 100, Math.random() * 512, 180, Math.random() * 512, 256);
        ctxWC.stroke();
      }
      // Giant Eye in Center
      // White sclera
      ctxWC.fillStyle = '#e8d8d8';
      ctxWC.beginPath();
      ctxWC.ellipse(256, 128, 120, 65, 0, 0, Math.PI * 2);
      ctxWC.fill();
      // Red veins on sclera
      ctxWC.strokeStyle = 'rgba(200, 0, 0, 0.6)';
      ctxWC.lineWidth = 1.5;
      ctxWC.beginPath();
      ctxWC.moveTo(140, 128); ctxWC.lineTo(180, 120);
      ctxWC.moveTo(370, 128); ctxWC.lineTo(330, 132);
      ctxWC.stroke();
      // Golden iris
      ctxWC.fillStyle = '#b8860b';
      ctxWC.beginPath();
      ctxWC.arc(256, 128, 45, 0, Math.PI * 2);
      ctxWC.fill();
      // Slit pupil (cat/reptile)
      ctxWC.fillStyle = '#000000';
      ctxWC.beginPath();
      ctxWC.ellipse(256, 128, 12, 38, 0, 0, Math.PI * 2);
      ctxWC.fill();
    }
    const texWC = new THREE.CanvasTexture(winCanvasCreepy);
    setWindowTextureCreepy(texWC);

    // 5. TV Static Canvas initialization
    const tvCanvas = document.createElement('canvas');
    tvCanvas.width = 128;
    tvCanvas.height = 128;
    tvCanvasRef.current = tvCanvas;
    tvCtxRef.current = tvCanvas.getContext('2d');
    const texTV = new THREE.CanvasTexture(tvCanvas);
    setTvStaticTexture(texTV);

    // 6. Wood Floor Planks
    const woodFloorCanvas = document.createElement('canvas');
    woodFloorCanvas.width = 512;
    woodFloorCanvas.height = 512;
    const ctxWF = woodFloorCanvas.getContext('2d');
    if (ctxWF) {
      ctxWF.fillStyle = '#222026';
      ctxWF.fillRect(0, 0, 512, 512);
      ctxWF.strokeStyle = '#141217';
      ctxWF.lineWidth = 3;
      for (let y = 0; y < 512; y += 64) {
        ctxWF.beginPath();
        ctxWF.moveTo(0, y);
        ctxWF.lineTo(512, y);
        ctxWF.stroke();
        const shift = (y / 64) % 2 === 0 ? 0 : 128;
        for (let x = shift; x <= 512; x += 256) {
          ctxWF.beginPath();
          ctxWF.moveTo(x, y);
          ctxWF.lineTo(x, y + 64);
          ctxWF.stroke();
        }
      }
      ctxWF.strokeStyle = '#2b292f';
      ctxWF.lineWidth = 1.5;
      for (let y = 8; y < 512; y += 16) {
        ctxWF.beginPath();
        ctxWF.moveTo(0, y + Math.sin(y * 0.1) * 3);
        ctxWF.lineTo(512, y + Math.cos(y * 0.1) * 3);
        ctxWF.stroke();
      }
    }
    const texWF = new THREE.CanvasTexture(woodFloorCanvas);
    texWF.wrapS = THREE.RepeatWrapping;
    texWF.wrapT = THREE.RepeatWrapping;
    texWF.repeat.set(4, 5);
    setWoodFloorTexture(texWF);

    // 7. Kitchen Tiles
    const kitchenTileCanvas = document.createElement('canvas');
    kitchenTileCanvas.width = 256;
    kitchenTileCanvas.height = 256;
    const ctxKT = kitchenTileCanvas.getContext('2d');
    if (ctxKT) {
      ctxKT.fillStyle = '#31343a';
      ctxKT.fillRect(0, 0, 256, 256);
      ctxKT.strokeStyle = '#1d1e22';
      ctxKT.lineWidth = 3;
      for (let i = 0; i <= 256; i += 32) {
        ctxKT.beginPath();
        ctxKT.moveTo(i, 0); ctxKT.lineTo(i, 256);
        ctxKT.moveTo(0, i); ctxKT.lineTo(256, i);
        ctxKT.stroke();
      }
      ctxKT.fillStyle = 'rgba(0, 0, 0, 0.15)';
      for (let i = 0; i < 40; i++) {
        ctxKT.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 12 + 6, Math.random() * 12 + 6);
      }
    }
    const texKT = new THREE.CanvasTexture(kitchenTileCanvas);
    texKT.wrapS = THREE.RepeatWrapping;
    texKT.wrapT = THREE.RepeatWrapping;
    texKT.repeat.set(2, 2.5);
    setKitchenTileTexture(texKT);

    // 8. Wallpaper
    const wallPaperCanvas = document.createElement('canvas');
    wallPaperCanvas.width = 256;
    wallPaperCanvas.height = 512;
    const ctxWP = wallPaperCanvas.getContext('2d');
    if (ctxWP) {
      ctxWP.fillStyle = '#262830';
      ctxWP.fillRect(0, 0, 256, 512);
      ctxWP.fillStyle = 'rgba(15, 15, 20, 0.22)';
      for (let x = 0; x < 256; x += 16) {
        ctxWP.fillRect(x, 0, 3, 512);
      }
      ctxWP.fillStyle = 'rgba(10, 5, 5, 0.07)';
      for (let i = 0; i < 15; i++) {
        ctxWP.beginPath();
        ctxWP.arc(Math.random() * 256, Math.random() * 512, Math.random() * 25 + 10, 0, Math.PI * 2);
        ctxWP.fill();
      }
    }
    const texWP = new THREE.CanvasTexture(wallPaperCanvas);
    texWP.wrapS = THREE.RepeatWrapping;
    texWP.wrapT = THREE.RepeatWrapping;
    texWP.repeat.set(6, 1);
    setWallPaperTexture(texWP);

    // 9. Rug / Carpet
    const rugCanvas = document.createElement('canvas');
    rugCanvas.width = 256;
    rugCanvas.height = 256;
    const ctxR = rugCanvas.getContext('2d');
    if (ctxR) {
      ctxR.fillStyle = '#3c0a0c';
      ctxR.fillRect(0, 0, 256, 256);
      ctxR.strokeStyle = '#a6824b';
      ctxR.lineWidth = 8;
      ctxR.strokeRect(12, 12, 232, 232);
      ctxR.fillStyle = '#a6824b';
      ctxR.beginPath();
      ctxR.moveTo(128, 45);
      ctxR.lineTo(211, 128);
      ctxR.lineTo(128, 211);
      ctxR.lineTo(45, 128);
      ctxR.fill();
      ctxR.fillStyle = '#220304';
      ctxR.beginPath();
      ctxR.arc(128, 128, 28, 0, Math.PI * 2);
      ctxR.fill();
      ctxR.strokeStyle = 'rgba(255,255,255,0.06)';
      ctxR.lineWidth = 1;
      for (let i = 0; i < 256; i += 4) {
        ctxR.beginPath();
        ctxR.moveTo(i, 0); ctxR.lineTo(i, 256);
        ctxR.moveTo(0, i); ctxR.lineTo(256, i);
        ctxR.stroke();
      }
    }
    const texR = new THREE.CanvasTexture(rugCanvas);
    setRugTexture(texR);

    // 10. Furniture Wood Veneer
    const woodFurnCanvas = document.createElement('canvas');
    woodFurnCanvas.width = 256;
    woodFurnCanvas.height = 256;
    const ctxWFurn = woodFurnCanvas.getContext('2d');
    if (ctxWFurn) {
      ctxWFurn.fillStyle = '#2d1f15';
      ctxWFurn.fillRect(0, 0, 256, 256);
      ctxWFurn.fillStyle = 'rgba(12, 6, 0, 0.3)';
      for (let y = 0; y < 256; y += 12) {
        ctxWFurn.fillRect(0, y, 256, 3);
      }
    }
    const texWFurn = new THREE.CanvasTexture(woodFurnCanvas);
    setFurnitureWoodTexture(texWFurn);

    return () => {
      // Clean up textures
      texPN.dispose();
      texPC.dispose();
      texWN.dispose();
      texWC.dispose();
      texTV.dispose();
      texWF.dispose();
      texKT.dispose();
      texWP.dispose();
      texR.dispose();
      texWFurn.dispose();
    };
  }, []);

  // Sync sounds on anomaly changes
  useEffect(() => {
    // TV audio check
    const isTvOn = activeAnomalyId === 'tv_turned_on';
    if (isTvOn && !prevTvState.current) {
      audio.startTVStatic();
    } else if (!isTvOn && prevTvState.current) {
      audio.stopTVStatic();
    }
    prevTvState.current = isTvOn;

    return () => {
      audio.stopTVStatic();
    };
  }, [activeAnomalyId]);

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime();

    // 1. Wall Clock Hands Rotation
    const isClockBackwards = activeAnomalyId === 'clock_backwards';
    if (clockSecondHandRef.current && clockMinuteHandRef.current) {
      if (isClockBackwards) {
        // Spin backwards rapidly
        clockSecondHandRef.current.rotation.y = -time * 24.0; // Rapid reverse
        clockMinuteHandRef.current.rotation.y = -time * 2.0;
        // Play click sound backwards
        const tickTime = Math.floor(time * 10);
        if (tickTime % 2 === 0 && !prevClockState.current) {
          audio.playClockTickBackwards();
          prevClockState.current = true;
        } else if (tickTime % 2 !== 0) {
          prevClockState.current = false;
        }
      } else {
        // Normal clock ticks
        clockSecondHandRef.current.rotation.y = -time;
        clockMinuteHandRef.current.rotation.y = -time / 60.0;
        // Play standard click
        const secondFloor = Math.floor(time);
        const tickTrigger = (time - secondFloor) < 0.05;
        if (tickTrigger && !prevClockState.current) {
          audio.playClockTick();
          prevClockState.current = true;
        } else if (!tickTrigger) {
          prevClockState.current = false;
        }
      }
    }

    // 2. Ceiling Fan Rotation
    const isFanMissing = activeAnomalyId === 'fan_missing';
    if (fanBladesRef.current && !isFanMissing) {
      fanBladesRef.current.rotation.y = time * 2.5; // spin blades
    }
    // 3. TV Static Texture Update
    if (activeAnomalyId === 'tv_turned_on' && tvCtxRef.current && tvStaticTexture) {
      const ctx = tvCtxRef.current;
      const imgData = ctx.createImageData(128, 128);
      for (let i = 0; i < imgData.data.length; i += 4) {
        const pixelVal = Math.floor(Math.random() * 255);
        imgData.data[i] = pixelVal;
        imgData.data[i + 1] = pixelVal;
        imgData.data[i + 2] = pixelVal;
        imgData.data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      tvStaticTexture.needsUpdate = true;
    }

    // 4. Proximity sanity drain checks
    const playerPos = state.camera.position;
    let sanityDeduct = 0;
    const clampedDelta = Math.min(delta, 0.1);

    if (activeAnomalyId === 'kitchen_shadow_figure') {
      const dist = playerPos.distanceTo(new THREE.Vector3(2.4, 1.6, 6.2));
      if (dist < 4.0) {
        sanityDeduct += (4.0 - dist) * 2.5 * clampedDelta;
      }
    }
    if (activeAnomalyId === 'closet_whispering') {
      const dist = playerPos.distanceTo(new THREE.Vector3(-4.7, 1.6, 1.8));
      if (dist < 3.2) {
        sanityDeduct += (3.2 - dist) * 1.8 * clampedDelta;
      }
    }
    if (activeAnomalyId === 'window_blood_sky') {
      const dist = playerPos.distanceTo(new THREE.Vector3(5.48, 1.6, 0));
      if (dist < 4.0) {
        sanityDeduct += (4.0 - dist) * 1.8 * clampedDelta;
      }
    }

    if (sanityDeduct > 0 && onSanityDamage) {
      onSanityDamage(sanityDeduct);
    }
  });

  // Anomaly parameters
  const isDeskChairRotated = activeAnomalyId === 'desk_chair_rotated';
  const isMugMissing = activeAnomalyId === 'kitchen_mug_missing';
  const isMugGiant = activeAnomalyId === 'kitchen_mug_giant';
  const isCabinetOpen = activeAnomalyId === 'kitchen_cabinet_open';
  const isTvOn = activeAnomalyId === 'tv_turned_on';
  const isLightOff = activeAnomalyId === 'bedroom_light_off';
  const isLightFlickering = activeAnomalyId === 'bedroom_light_flickering';
  const isChairUpsideDown = activeAnomalyId === 'dining_chair_upside_down';
  const isPaintingInverted = activeAnomalyId === 'painting_inverted';
  const isPaintingCreepy = activeAnomalyId === 'painting_creepy';
  const isFanMissing = activeAnomalyId === 'fan_missing';
  const isWindowBloodSky = activeAnomalyId === 'window_blood_sky';
  const isWallBloodRed = activeAnomalyId === 'wall_blood_red';
  const isShadowFigure = activeAnomalyId === 'kitchen_shadow_figure';

  // Light flicker computation
  let activeLightIntensity = 0.85;
  if (isLightOff) {
    activeLightIntensity = 0.0;
  } else if (isLightFlickering) {
    // Create random flickering
    const rand = Math.random();
    activeLightIntensity = rand > 0.8 ? 0.9 : rand > 0.4 ? 0.05 : rand > 0.15 ? 0.7 : 0.0;
  }

  return (
    <group>
      {/* ========================================================
          LIGHTING SYSTEM
          ======================================================== */}
      {/* Low ambient light for horror atmosphere */}
      <ambientLight intensity={0.045} color="#0c111e" />
      
      {/* Main Ceiling Light */}
      <group position={[0, 2.8, 0]}>
        {/* Bulbs mesh */}
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.15, 8]} />
          <meshBasicMaterial color={activeLightIntensity > 0.2 ? '#fffaed' : '#555555'} />
        </mesh>
        {/* Ceiling light source casting shadows */}
        <pointLight
          castShadow={activeLightIntensity > 0}
          intensity={activeLightIntensity * 1.35}
          color="#ffeedd"
          distance={20}
          decay={1.5}
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0005}
          shadow-camera-near={0.3}
          shadow-camera-far={20}
        />
      </group>

      {/* Bedside Lamp Light (Warm Glow) */}
      <group position={[-4.7, 0.8, -3.8]}>
        <pointLight
          intensity={0.25}
          color="#ffaa44"
          distance={6}
          decay={2}
        />
      </group>

      {/* TV Screen Emission (Glow when TV is ON) */}
      {isTvOn && (
        <pointLight
          position={[0, 1.2, 5.8]}
          intensity={0.35 + Math.sin(Date.now() * 0.05) * 0.05} // subtle dynamic flicker
          color="#aaccff"
          distance={8}
          decay={1.8}
        />
      )}

      {/* ========================================================
          ROOM SHELL (WALLS, FLOOR, CEILING)
          ======================================================== */}
      {/* Floor: Dark Grey Oak look */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[11, 15]} />
        <meshStandardMaterial 
          map={woodFloorTexture || undefined} 
          roughness={0.85} 
          metalness={0.05} 
        />
      </mesh>

      {/* Kitchen Tiles Floor (elevated 0.002 to prevent z-fighting) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.75, 0.002, 5.5]} receiveShadow>
        <planeGeometry args={[3.5, 4.0]} />
        <meshStandardMaterial 
          map={kitchenTileTexture || undefined} 
          roughness={0.5} 
        />
      </mesh>

      {/* Ceiling: Concrete grey */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.0, 0]}>
        <planeGeometry args={[11, 15]} />
        <meshStandardMaterial color="#1f2025" roughness={0.9} />
      </mesh>

      {/* Back Wall (Kitchen / Z = 7.5) */}
      <mesh position={[0, 1.5, 7.5]} receiveShadow>
        <planeGeometry args={[11, 3.0]} />
        <meshStandardMaterial 
          map={wallPaperTexture || undefined} 
          roughness={0.9} 
        />
      </mesh>

      {/* Front Wall (Exit Door / Z = -7.5) */}
      <mesh rotation={[0, Math.PI, 0]} position={[0, 1.5, -7.5]} receiveShadow>
        <planeGeometry args={[11, 3.0]} />
        <meshStandardMaterial 
          map={wallPaperTexture || undefined} 
          roughness={0.9} 
        />
      </mesh>

      {/* Left Wall (Bedroom / X = -5.5) */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-5.5, 1.5, 0]} receiveShadow>
        <planeGeometry args={[15, 3.0]} />
        {/* Wall Color change Anomaly (turns deep blood red) */}
        <meshStandardMaterial 
          map={isWallBloodRed ? undefined : (wallPaperTexture || undefined)}
          color={isWallBloodRed ? '#550000' : undefined} 
          roughness={isWallBloodRed ? 0.95 : 0.9} 
        />
      </mesh>

      {/* Right Wall (Living Room / X = 5.5) */}
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[5.5, 1.5, 0]} receiveShadow>
        <planeGeometry args={[15, 3.0]} />
        <meshStandardMaterial 
          map={wallPaperTexture || undefined} 
          roughness={0.9} 
        />
      </mesh>

      {/* ========================================================
          STRUCTURAL ARCHITECTURE (BASEBOARDS, MOLDINGS, PIPES, PILLARS)
          ======================================================== */}
      {/* Baseboards (Skirting boards at floor level Y=0.06) */}
      <group>
        {/* Back Wall Baseboard */}
        <mesh position={[0, 0.06, 7.465]}>
          <boxGeometry args={[11, 0.12, 0.03]} />
          <meshStandardMaterial color="#1a120c" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        {/* Front Wall Baseboards (split for door) */}
        <mesh position={[-3.1, 0.06, -7.465]}>
          <boxGeometry args={[4.8, 0.12, 0.03]} />
          <meshStandardMaterial color="#1a120c" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        <mesh position={[3.1, 0.06, -7.465]}>
          <boxGeometry args={[4.8, 0.12, 0.03]} />
          <meshStandardMaterial color="#1a120c" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        {/* Left Wall Baseboard */}
        <mesh position={[-5.465, 0.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[15, 0.12, 0.03]} />
          <meshStandardMaterial color="#1a120c" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        {/* Right Wall Baseboard */}
        <mesh position={[5.465, 0.06, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[15, 0.12, 0.03]} />
          <meshStandardMaterial color="#1a120c" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
      </group>

      {/* Crown Moldings (at ceiling level Y=2.94) */}
      <group>
        <mesh position={[0, 2.94, 7.46]}>
          <boxGeometry args={[11, 0.12, 0.04]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.94, -7.46]}>
          <boxGeometry args={[11, 0.12, 0.04]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.8} />
        </mesh>
        <mesh position={[-5.46, 2.94, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[15, 0.12, 0.04]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.8} />
        </mesh>
        <mesh position={[5.46, 2.94, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[15, 0.12, 0.04]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.8} />
        </mesh>
      </group>

      {/* Corner Columns/Pillars */}
      <group>
        <mesh position={[-5.35, 1.5, 7.35]} castShadow>
          <boxGeometry args={[0.3, 3.0, 0.3]} />
          <meshStandardMaterial map={wallPaperTexture || undefined} roughness={0.9} />
        </mesh>
        <mesh position={[5.35, 1.5, 7.35]} castShadow>
          <boxGeometry args={[0.3, 3.0, 0.3]} />
          <meshStandardMaterial map={wallPaperTexture || undefined} roughness={0.9} />
        </mesh>
        <mesh position={[-5.35, 1.5, -7.35]} castShadow>
          <boxGeometry args={[0.3, 3.0, 0.3]} />
          <meshStandardMaterial map={wallPaperTexture || undefined} roughness={0.9} />
        </mesh>
        <mesh position={[5.35, 1.5, -7.35]} castShadow>
          <boxGeometry args={[0.3, 3.0, 0.3]} />
          <meshStandardMaterial map={wallPaperTexture || undefined} roughness={0.9} />
        </mesh>
      </group>

      {/* Ceiling Pipes & Wall Vent Grate */}
      <group>
        {/* Metal pipe along the right ceiling corner */}
        <mesh position={[5.2, 2.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 14.8, 8]} />
          <meshStandardMaterial color="#404247" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[5.2, 2.75, -4.5]}>
          <torusGeometry args={[0.07, 0.015, 6, 12]} />
          <meshStandardMaterial color="#1e1e1e" metalness={0.8} />
        </mesh>
        <mesh position={[5.2, 2.75, 4.5]}>
          <torusGeometry args={[0.07, 0.015, 6, 12]} />
          <meshStandardMaterial color="#1e1e1e" metalness={0.8} />
        </mesh>

        {/* Industrial wall ventilation grate on back kitchen wall */}
        <group position={[0, 2.4, 7.46]} rotation={[0, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.6, 0.4, 0.03]} />
            <meshStandardMaterial color="#2d2f33" metalness={0.7} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <boxGeometry args={[0.5, 0.3, 0.01]} />
            <meshBasicMaterial color="#030303" />
          </mesh>
        </group>
      </group>


      {/* ========================================================
          BEDROOM FURNITURE & ASSETS (Bottom-left area)
          ======================================================== */}
      {/* Bedroom Carpet Rug (placed under the bed area) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.8, 0.005, -5.2]} receiveShadow>
        <planeGeometry args={[2.5, 3.2]} />
        <meshStandardMaterial map={rugTexture || undefined} roughness={0.9} />
      </mesh>

      {/* 1. Bed */}
      <group position={[-4.2, 0, -5.5]} userData={{ objectId: 'bed' }}>
        {/* Metal legs */}
        <mesh position={[-0.7, 0.08, -1.0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#333" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.7, 0.08, -1.0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#333" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.7, 0.08, 1.0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#333" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.7, 0.08, 1.0]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.16, 8]} />
          <meshStandardMaterial color="#333" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Headboard */}
        <mesh position={[0, 0.75, -1.08]} castShadow>
          <boxGeometry args={[1.5, 0.8, 0.06]} />
          <meshStandardMaterial color="#2d1f15" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>

        {/* Bed Base Frame */}
        <mesh position={[0, 0.23, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.14, 2.2]} />
          <meshStandardMaterial color="#2c1e14" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        {/* Mattress */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.28, 2.1]} />
          <meshStandardMaterial color="#d8d5d1" roughness={0.95} />
        </mesh>
        {/* Double Pillows */}
        <mesh position={[-0.32, 0.58, -0.82]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.55, 0.1, 0.38]} />
          <meshStandardMaterial color="#ecebe8" roughness={0.9} />
        </mesh>
        <mesh position={[0.32, 0.58, -0.82]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.55, 0.1, 0.38]} />
          <meshStandardMaterial color="#ecebe8" roughness={0.9} />
        </mesh>
        {/* Blanket */}
        <mesh position={[0, 0.55, 0.15]} castShadow>
          <boxGeometry args={[1.42, 0.06, 1.7]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
        </mesh>
      </group>

      {/* 2. Bedside Table */}
      <group position={[-4.8, 0, -3.8]} userData={{ objectId: 'bedside_table' }}>
        {/* Main Cabinet drawer */}
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.6, 0.6]} />
          <meshStandardMaterial color="#2c1e14" roughness={0.75} />
        </mesh>
        {/* Drawer handle */}
        <mesh position={[0, 0.4, 0.31]}>
          <boxGeometry args={[0.15, 0.05, 0.04]} />
          <meshStandardMaterial color="#b8860b" roughness={0.2} metalness={0.8} />
        </mesh>
        {/* Bedside Lamp base */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.1, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.2, 8]} />
          <meshStandardMaterial color="#333333" metalness={0.9} />
        </mesh>
        {/* Lamp Shade */}
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, 0.3, 12]} />
          <meshStandardMaterial color="#eeddcc" roughness={0.6} />
        </mesh>
      </group>

      {/* 3. Study Desk */}
      <group position={[-4.5, 0, -1.8]} userData={{ objectId: 'study_desk' }}>
        {/* Table Top */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.05, 1.5]} />
          <meshStandardMaterial color="#3a2512" roughness={0.6} />
        </mesh>
        {/* Table Legs */}
        <mesh position={[-0.45, 0.375, -0.7]} castShadow>
          <boxGeometry args={[0.06, 0.75, 0.06]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
        </mesh>
        <mesh position={[-0.45, 0.375, 0.7]} castShadow>
          <boxGeometry args={[0.06, 0.75, 0.06]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
        </mesh>
        <mesh position={[0.45, 0.375, -0.7]} castShadow>
          <boxGeometry args={[0.06, 0.75, 0.06]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
        </mesh>
        <mesh position={[0.45, 0.375, 0.7]} castShadow>
          <boxGeometry args={[0.06, 0.75, 0.06]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
        </mesh>
        {/* Stack of books on desk */}
        <group position={[0.2, 0.8, -0.3]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.3, 0.04, 0.22]} />
            <meshStandardMaterial color="#8b0000" roughness={0.7} />
          </mesh>
          <mesh position={[0.02, 0.06, 0.01]}>
            <boxGeometry args={[0.28, 0.04, 0.2]} />
            <meshStandardMaterial color="#000080" roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* 4. Desk Chair (Anomaly: Rotated 180 degrees) */}
      <group 
        position={[-3.3, 0, -1.8]} 
        rotation={[0, isDeskChairRotated ? -Math.PI / 2 : Math.PI / 2, 0]} // normal faces desk (-X direction)
        userData={{ objectId: 'desk_chair' }}
      >
        {/* Chair Seat */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 0.04, 0.45]} />
          <meshStandardMaterial color="#423429" roughness={0.7} />
        </mesh>
        {/* Chair Backrest */}
        <mesh position={[-0.2, 0.8, 0]} castShadow>
          <boxGeometry args={[0.04, 0.45, 0.42]} />
          <meshStandardMaterial color="#423429" roughness={0.7} />
        </mesh>
        {/* Chair legs */}
        <mesh position={[-0.18, 0.225, -0.18]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.9} />
        </mesh>
        <mesh position={[-0.18, 0.225, 0.18]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.9} />
        </mesh>
        <mesh position={[0.18, 0.225, -0.18]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.9} />
        </mesh>
        <mesh position={[0.18, 0.225, 0.18]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.9} />
        </mesh>
      </group>

      {/* 5. Wall Painting (Anomaly: Inverted or creepy design) */}
      <group 
        position={[-5.48, 1.8, -5.5]} 
        rotation={[0, Math.PI / 2, isPaintingInverted ? Math.PI : 0]} 
        userData={{ objectId: 'painting' }}
      >
        {/* Outer Frame */}
        <mesh castShadow>
          <boxGeometry args={[1.2, 0.8, 0.04]} />
          <meshStandardMaterial color="#1a0f05" roughness={0.8} />
        </mesh>
        {/* Canvas */}
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[1.1, 0.7]} />
          {paintingTextureNormal && paintingTextureCreepy && (
            <meshBasicMaterial 
              map={isPaintingCreepy ? paintingTextureCreepy : paintingTextureNormal} 
            />
          )}
        </mesh>
      </group>

      {/* 6. Wardrobe (Anomaly: Slightly cracked open & creepy sounds) */}
      <group position={[-4.7, 0, 1.8]} userData={{ objectId: 'wardrobe' }}>
        {/* Main Cabinet Box */}
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 2.2, 1.6]} />
          <meshStandardMaterial color="#261a10" roughness={0.8} />
        </mesh>
        {/* Left Closet Door */}
        <mesh 
          ref={closetDoorLeftRef}
          position={[0.41, 1.1, -0.39]} 
          rotation={[0, activeAnomalyId === 'closet_whispering' ? 0.45 : 0, 0]} 
          castShadow
        >
          <boxGeometry args={[0.02, 2.16, 0.78]} />
          <meshStandardMaterial color="#352518" roughness={0.8} />
        </mesh>
        {/* Right Closet Door */}
        <mesh 
          ref={closetDoorRightRef}
          position={[0.41, 1.1, 0.39]} 
          rotation={[0, activeAnomalyId === 'closet_whispering' ? -0.45 : 0, 0]} 
          castShadow
        >
          <boxGeometry args={[0.02, 2.16, 0.78]} />
          <meshStandardMaterial color="#352518" roughness={0.8} />
        </mesh>
        {/* Cabinet inside void (if cracked open) */}
        {activeAnomalyId === 'closet_whispering' && (
          <mesh position={[0.39, 1.1, 0]}>
            <boxGeometry args={[0.01, 2.1, 1.5]} />
            <meshBasicMaterial color="#000000" />
          </mesh>
        )}
      </group>

      {/* Decorative Bookshelf next to wardrobe */}
      <group position={[-4.7, 0, 3.6]}>
        {/* Outer Casing */}
        <mesh castShadow receiveShadow position={[0, 0.9, 0]}>
          <boxGeometry args={[0.5, 1.8, 0.8]} />
          <meshStandardMaterial color="#2d1f15" map={furnitureWoodTexture || undefined} roughness={0.7} />
        </mesh>
        {/* Inner void back board */}
        <mesh position={[0.23, 0.9, 0]}>
          <boxGeometry args={[0.02, 1.76, 0.76]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        {/* Shelves */}
        <mesh position={[0.1, 0.45, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.76]} />
          <meshStandardMaterial color="#1a120a" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.9, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.76]} />
          <meshStandardMaterial color="#1a120a" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 1.35, 0]}>
          <boxGeometry args={[0.3, 0.03, 0.76]} />
          <meshStandardMaterial color="#1a120a" roughness={0.8} />
        </mesh>
        
        {/* Books on Shelf 1 (Bottom Y=0.0) */}
        <group position={[0.05, 0.05, 0]}>
          <mesh position={[0, 0.15, -0.2]}>
            <boxGeometry args={[0.18, 0.28, 0.06]} />
            <meshStandardMaterial color="#8b0000" roughness={0.8} />
          </mesh>
          <mesh position={[0.02, 0.13, -0.12]}>
            <boxGeometry args={[0.18, 0.24, 0.07]} />
            <meshStandardMaterial color="#1f4477" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.16, -0.05]}>
            <boxGeometry args={[0.18, 0.3, 0.05]} />
            <meshStandardMaterial color="#225522" roughness={0.8} />
          </mesh>
        </group>

        {/* Books on Shelf 2 (Y=0.45) */}
        <group position={[0.05, 0.48, 0]}>
          <mesh position={[0, 0.15, 0.1]}>
            <boxGeometry args={[0.18, 0.26, 0.06]} />
            <meshStandardMaterial color="#b8860b" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.14, 0.18]}>
            <boxGeometry args={[0.18, 0.24, 0.05]} />
            <meshStandardMaterial color="#4b0082" roughness={0.8} />
          </mesh>
        </group>

        {/* Books on Shelf 3 (Y=0.9) */}
        <group position={[0.05, 0.93, 0]}>
          <mesh position={[0, 0.15, -0.15]} rotation={[0, 0, -0.15]}>
            <boxGeometry args={[0.18, 0.28, 0.07]} />
            <meshStandardMaterial color="#008080" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.12, 0.1]}>
            <boxGeometry args={[0.18, 0.22, 0.06]} />
            <meshStandardMaterial color="#333" roughness={0.8} />
          </mesh>
        </group>
      </group>


      {/* ========================================================
          LIVING ROOM FURNITURE & ASSETS (Right-center area)
          ======================================================== */}
      {/* 7. Dining Table */}
      <group position={[4.2, 0, 0]} userData={{ objectId: 'dining_table' }}>
        {/* Table Top */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.05, 1.2]} />
          <meshStandardMaterial color="#2c1a0e" roughness={0.65} />
        </mesh>
        {/* Table Legs */}
        <mesh position={[-0.5, 0.375, -0.5]} castShadow>
          <boxGeometry args={[0.08, 0.75, 0.08]} />
          <meshStandardMaterial color="#111111" roughness={0.9} />
        </mesh>
        <mesh position={[-0.5, 0.375, 0.5]} castShadow>
          <boxGeometry args={[0.08, 0.75, 0.08]} />
          <meshStandardMaterial color="#111111" roughness={0.9} />
        </mesh>
        <mesh position={[0.5, 0.375, -0.5]} castShadow>
          <boxGeometry args={[0.08, 0.75, 0.08]} />
          <meshStandardMaterial color="#111111" roughness={0.9} />
        </mesh>
        <mesh position={[0.5, 0.375, 0.5]} castShadow>
          <boxGeometry args={[0.08, 0.75, 0.08]} />
          <meshStandardMaterial color="#111111" roughness={0.9} />
        </mesh>
        {/* Linen Placemats on Table Top */}
        <mesh position={[0, 0.78, 0.4]}>
          <boxGeometry args={[0.4, 0.005, 0.28]} />
          <meshStandardMaterial color="#5c4d3c" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.78, -0.4]}>
          <boxGeometry args={[0.4, 0.005, 0.28]} />
          <meshStandardMaterial color="#5c4d3c" roughness={0.9} />
        </mesh>
        {/* Centerpiece Tray with Candle */}
        <group position={[0, 0.776, 0]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.22, 0.015, 0.22]} />
            <meshStandardMaterial color="#1c1c1c" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.06, 8]} />
            <meshStandardMaterial color="#ecebe8" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <sphereGeometry args={[0.015, 6, 6]} />
            <meshBasicMaterial color="#ffaa44" />
          </mesh>
        </group>
      </group>

      {/* 8. Dining Chair (Anomaly: Upside down on the table) */}
      <group 
        position={[4.2, isChairUpsideDown ? 1.08 : 0, -0.8]} 
        rotation={[isChairUpsideDown ? Math.PI : 0, 0, 0]} 
        userData={{ objectId: 'dining_chair' }}
      >
        {/* Seat */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.04, 0.42]} />
          <meshStandardMaterial color="#2d1d11" roughness={0.7} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, 0.85, -0.18]} castShadow>
          <boxGeometry args={[0.38, 0.4, 0.04]} />
          <meshStandardMaterial color="#2d1d11" roughness={0.7} />
        </mesh>
        {/* Chair legs */}
        <mesh position={[-0.17, 0.225, -0.17]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.45, 6]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
        <mesh position={[-0.17, 0.225, 0.17]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.45, 6]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
        <mesh position={[0.17, 0.225, -0.17]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.45, 6]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
        <mesh position={[0.17, 0.225, 0.17]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.45, 6]} />
          <meshStandardMaterial color="#151515" roughness={0.9} />
        </mesh>
      </group>

      {/* 9. TV Cabinet Stand & TV (Anomaly: TV ON static noise) */}
      <group position={[0, 0, 6.8]} userData={{ objectId: 'tv' }}>
        {/* TV Stand Cabinet */}
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.5, 0.7]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.75} />
        </mesh>
        {/* TV Frame */}
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[1.6, 0.95, 0.08]} />
          <meshStandardMaterial color="#0b0b0b" roughness={0.3} />
        </mesh>
        {/* TV Base Stand */}
        <mesh position={[0, 0.54, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.1, 8]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        <mesh position={[0, 0.51, 0]}>
          <boxGeometry args={[0.4, 0.02, 0.3]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        {/* TV Screen Mesh */}
        <mesh position={[0, 1.05, 0.045]}>
          <planeGeometry args={[1.5, 0.85]} />
          {isTvOn && tvStaticTexture ? (
            <meshBasicMaterial map={tvStaticTexture} />
          ) : (
            <meshStandardMaterial color="#050505" roughness={0.15} metalness={0.9} />
          )}
        </mesh>
        {/* Dangling cables/wires behind TV stand */}
        <mesh position={[0.15, 0.68, -0.06]} rotation={[0.1, 0.05, -0.15]}>
          <cylinderGeometry args={[0.008, 0.008, 0.35, 6]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh position={[-0.2, 0.68, -0.07]} rotation={[-0.15, -0.05, 0.2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.38, 6]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
      </group>

      {/* 10. Window (Anomaly: Blood-red sky and Creepy Giant Eye) */}
      <group position={[5.48, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} userData={{ objectId: 'window' }}>
        {/* Frame Outer Backing */}
        <mesh>
          <boxGeometry args={[2.4, 1.6, 0.04]} />
          <meshStandardMaterial color="#101114" roughness={0.9} />
        </mesh>
        {/* Left Frame Molding */}
        <mesh position={[-1.16, 0, 0.025]}>
          <boxGeometry args={[0.08, 1.6, 0.08]} />
          <meshStandardMaterial color="#1a1b1f" roughness={0.8} />
        </mesh>
        {/* Right Frame Molding */}
        <mesh position={[1.16, 0, 0.025]}>
          <boxGeometry args={[0.08, 1.6, 0.08]} />
          <meshStandardMaterial color="#1a1b1f" roughness={0.8} />
        </mesh>
        {/* Top Frame Molding */}
        <mesh position={[0, 0.76, 0.025]}>
          <boxGeometry args={[2.4, 0.08, 0.08]} />
          <meshStandardMaterial color="#1a1b1f" roughness={0.8} />
        </mesh>
        {/* Bottom Window Sill */}
        <mesh position={[0, -0.77, 0.035]}>
          <boxGeometry args={[2.48, 0.06, 0.12]} />
          <meshStandardMaterial color="#131417" roughness={0.7} />
        </mesh>
        {/* Center Vertical Mullion Bar */}
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[0.04, 1.44, 0.05]} />
          <meshStandardMaterial color="#18191c" roughness={0.8} />
        </mesh>
        {/* Center Horizontal Transom Bar */}
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[2.24, 0.03, 0.05]} />
          <meshStandardMaterial color="#18191c" roughness={0.8} />
        </mesh>
        {/* Glass panes */}
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[2.2, 1.4]} />
          <meshStandardMaterial 
            color="#2a3b5c" 
            transparent 
            opacity={0.3} 
            roughness={0.05} 
            metalness={0.9} 
          />
        </mesh>
        {/* Background Skyline Canvas */}
        <mesh position={[0, 0, -0.15]}>
          <planeGeometry args={[2.8, 1.8]} />
          {windowTextureNormal && windowTextureCreepy && (
            <meshBasicMaterial 
              map={isWindowBloodSky ? windowTextureCreepy : windowTextureNormal} 
            />
          )}
        </mesh>
      </group>


      {/* ========================================================
          CEILING FAN (Anomaly: Missing)
          ======================================================== */}
      {!isFanMissing && (
        <group position={[0, 2.9, 0]} userData={{ objectId: 'fan' }}>
          {/* Fan Anchor shaft */}
          <mesh position={[0, -0.15, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.3, 8]} />
            <meshStandardMaterial color="#2d2d2d" metalness={0.8} />
          </mesh>
          {/* Fan Center Motor casing */}
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.1, 12]} />
            <meshStandardMaterial color="#1f1f1f" roughness={0.7} />
          </mesh>
          {/* Blades Rotating group */}
          <group ref={fanBladesRef} position={[0, -0.3, 0]}>
            {/* Blade 1 */}
            <group rotation={[0, 0, 0]}>
              <mesh position={[0.4, 0, 0]}>
                <boxGeometry args={[0.7, 0.015, 0.08]} />
                <meshStandardMaterial color="#111111" roughness={0.9} />
              </mesh>
            </group>
            {/* Blade 2 */}
            <group rotation={[0, (Math.PI * 2) / 3, 0]}>
              <mesh position={[0.4, 0, 0]}>
                <boxGeometry args={[0.7, 0.015, 0.08]} />
                <meshStandardMaterial color="#111111" roughness={0.9} />
              </mesh>
            </group>
            {/* Blade 3 */}
            <group rotation={[0, -(Math.PI * 2) / 3, 0]}>
              <mesh position={[0.4, 0, 0]}>
                <boxGeometry args={[0.7, 0.015, 0.08]} />
                <meshStandardMaterial color="#111111" roughness={0.9} />
              </mesh>
            </group>
          </group>
        </group>
      )}


      {/* ========================================================
          KITCHEN CORNER (Back-right area)
          ======================================================== */}
      {/* 11. Kitchen Counter & Sink */}
      <group position={[4.0, 0, 5.8]}>
        {/* Main Base cabinet structure */}
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 0.9, 2.4]} />
          <meshStandardMaterial color="#2e3034" roughness={0.8} />
        </mesh>
        {/* Counter cabinet detailing - Cupboard Doors on Left Face (X = -1.0) */}
        <group>
          {/* Left Door */}
          <mesh position={[-1.01, 0.43, -0.58]}>
            <boxGeometry args={[0.02, 0.76, 1.12]} />
            <meshStandardMaterial color="#222428" roughness={0.8} />
          </mesh>
          {/* Left Door Handle */}
          <mesh position={[-1.03, 0.5, -0.1]}>
            <cylinderGeometry args={[0.01, 0.01, 0.12, 8]} />
            <meshStandardMaterial color="#9c9c9c" metalness={0.9} roughness={0.15} />
          </mesh>
          {/* Right Door */}
          <mesh position={[-1.01, 0.43, 0.58]}>
            <boxGeometry args={[0.02, 0.76, 1.12]} />
            <meshStandardMaterial color="#222428" roughness={0.8} />
          </mesh>
          {/* Right Door Handle */}
          <mesh position={[-1.03, 0.5, 0.1]}>
            <cylinderGeometry args={[0.01, 0.01, 0.12, 8]} />
            <meshStandardMaterial color="#9c9c9c" metalness={0.9} roughness={0.15} />
          </mesh>
        </group>
        {/* Counter cabinet detailing - Drawers on Front Face (Z = -1.2) */}
        <group>
          {/* Top Drawer */}
          <mesh position={[0, 0.72, -1.21]}>
            <boxGeometry args={[1.9, 0.22, 0.02]} />
            <meshStandardMaterial color="#222428" roughness={0.8} />
          </mesh>
          {/* Top Drawer Handle */}
          <mesh position={[0, 0.72, -1.23]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.2, 8]} />
            <meshStandardMaterial color="#9c9c9c" metalness={0.9} roughness={0.15} />
          </mesh>
          {/* Bottom Drawer */}
          <mesh position={[0, 0.32, -1.21]}>
            <boxGeometry args={[1.9, 0.42, 0.02]} />
            <meshStandardMaterial color="#222428" roughness={0.8} />
          </mesh>
          {/* Bottom Drawer Handle */}
          <mesh position={[0, 0.32, -1.23]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.2, 8]} />
            <meshStandardMaterial color="#9c9c9c" metalness={0.9} roughness={0.15} />
          </mesh>
        </group>
        {/* Marble Counter top */}
        <mesh position={[0, 0.925, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.04, 0.05, 2.44]} />
          <meshStandardMaterial color="#a0a4b0" roughness={0.35} />
        </mesh>

        {/* Kitchen Sink cutout */}
        <group position={[-0.3, 0.95, 0.1]} userData={{ objectId: 'kitchen_sink' }}>
          {/* Metal Sink rim */}
          <mesh>
            <boxGeometry args={[0.75, 0.01, 0.85]} />
            <meshStandardMaterial color="#888888" roughness={0.1} metalness={0.9} />
          </mesh>
          {/* Sink Inner depth box */}
          <mesh position={[0, -0.01, 0]}>
            <boxGeometry args={[0.7, 0.01, 0.8]} />
            <meshBasicMaterial color="#151515" />
          </mesh>
          {/* Faucet Tap */}
          <group position={[-0.3, 0.15, 0]}>
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 0.25, 8]} />
              <meshStandardMaterial color="#cccccc" roughness={0.05} metalness={0.9} />
            </mesh>
            <mesh position={[0.05, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.012, 0.1, 8]} />
              <meshStandardMaterial color="#cccccc" roughness={0.05} metalness={0.9} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 12. Wall Clock (Anomaly: Hands spin backward at fast rate) */}
      <group position={[5.48, 2.0, 4.5]} rotation={[0, -Math.PI / 2, 0]} userData={{ objectId: 'clock' }}>
        {/* Frame Outer circular */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
          <meshStandardMaterial color="#1a1c24" roughness={0.7} />
        </mesh>
        {/* Face plate */}
        <mesh position={[-0.03, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.27, 0.27, 0.01, 24]} />
          <meshStandardMaterial color="#e5e5d5" roughness={0.95} />
        </mesh>
        {/* Hour indicator marks */}
        <mesh position={[-0.036, 0.22, 0]}>
          <boxGeometry args={[0.01, 0.04, 0.02]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        <mesh position={[-0.036, -0.22, 0]}>
          <boxGeometry args={[0.01, 0.04, 0.02]} />
          <meshBasicMaterial color="#111" />
        </mesh>
        {/* Second Hand (rotates) */}
        <group ref={clockSecondHandRef} position={[-0.036, 0, 0]}>
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[0.005, 0.18, 0.005]} />
            <meshBasicMaterial color="#8b0000" />
          </mesh>
        </group>
        {/* Minute Hand (rotates) */}
        <group ref={clockMinuteHandRef} position={[-0.036, 0, 0]}>
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[0.01, 0.14, 0.008]} />
            <meshBasicMaterial color="#111" />
          </mesh>
        </group>
      </group>

      {/* 13. Kitchen Wall Cabinet (Anomaly: Cabinet swung wide open) */}
      <group position={[4.0, 2.1, 7.42]} userData={{ objectId: 'kitchen_cabinet' }}>
        {/* Outer Casing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.7, 0.4]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.8} />
        </mesh>
        {/* Cabinet Door (Swings from left side hinge) */}
        {/* We place the pivot point of the hinge at X = -0.58 */}
        <group 
          position={[-0.58, 0, 0.21]} 
          rotation={[0, isCabinetOpen ? -Math.PI / 1.7 : 0, 0]}
        >
          <mesh ref={kitchenCabinetDoorRef} position={[0.58, 0, 0]}>
            <boxGeometry args={[1.16, 0.66, 0.03]} />
            <meshStandardMaterial color="#42454a" roughness={0.8} />
          </mesh>
          {/* Cabinet knob handle */}
          <mesh position={[1.05, 0, 0.02]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
          </mesh>
        </group>
        {/* Inside shelf void if open */}
        {isCabinetOpen && (
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[1.16, 0.66, 0.25]} />
            <meshBasicMaterial color="#050505" />
          </mesh>
        )}
      </group>

      {/* 14. Red Mug on Counter (Anomaly: Missing or Giant) */}
      {!isMugMissing && (
        <group 
          position={[3.5, 0.95, 5.5]} 
          scale={isMugGiant ? [3.5, 3.5, 3.5] : [1, 1, 1]}
          userData={{ objectId: 'kitchen_mug' }}
        >
          {/* Mug Cup Cylinder */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.16, 12]} />
            <meshStandardMaterial color="#a31414" roughness={0.2} metalness={0.1} />
          </mesh>
          {/* Handle */}
          <mesh position={[0.06, 0.08, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.04, 0.012, 6, 16]} />
            <meshStandardMaterial color="#a31414" roughness={0.2} />
          </mesh>
        </group>
      )}


      {/* ========================================================
          EXIT DOOR (Z = -7.5, X = 0)
          ======================================================== */}
      <group position={[0, 0, -7.48]} userData={{ objectId: 'exit_door' }}>
        {/* Door Frame Outer Backing */}
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[1.12, 2.06, 0.05]} />
          <meshStandardMaterial color="#101114" roughness={0.9} />
        </mesh>
        {/* Left Frame Trim */}
        <mesh position={[-0.53, 1.0, 0.02]}>
          <boxGeometry args={[0.06, 2.02, 0.08]} />
          <meshStandardMaterial color="#1e2025" roughness={0.8} />
        </mesh>
        {/* Right Frame Trim */}
        <mesh position={[0.53, 1.0, 0.02]}>
          <boxGeometry args={[0.06, 2.02, 0.08]} />
          <meshStandardMaterial color="#1e2025" roughness={0.8} />
        </mesh>
        {/* Top Frame Trim */}
        <mesh position={[0, 2.01, 0.02]}>
          <boxGeometry args={[1.12, 0.06, 0.08]} />
          <meshStandardMaterial color="#1e2025" roughness={0.8} />
        </mesh>
        {/* Inner Panel */}
        <mesh position={[0, 1.0, 0.01]} castShadow>
          <boxGeometry args={[0.98, 1.98, 0.03]} />
          <meshStandardMaterial color="#333842" roughness={0.7} />
        </mesh>
        {/* Door Knob handle */}
        <mesh position={[-0.38, 1.0, 0.04]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#b8860b" roughness={0.1} metalness={0.9} />
        </mesh>
        {/* Handle metal bracket bar */}
        <mesh position={[-0.38, 1.0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.04, 8]} />
          <meshStandardMaterial color="#b8860b" metalness={0.9} />
        </mesh>
      </group>

      {/* 15. Kitchen Shadow Figure Anomaly */}
      {isShadowFigure && (
        <group position={[2.4, 0, 6.2]} userData={{ objectId: 'kitchen_shadow_figure' }}>
          {/* Torso */}
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.12, 1.4, 8]} />
            <meshBasicMaterial color="#020202" transparent opacity={0.97} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 1.7, 0]} castShadow>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshBasicMaterial color="#020202" transparent opacity={0.97} />
          </mesh>
          {/* Glowing faint red eyes */}
          <mesh position={[-0.045, 1.72, -0.13]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ff2222" />
          </mesh>
          <mesh position={[0.045, 1.72, -0.13]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <meshBasicMaterial color="#ff2222" />
          </mesh>
        </group>
      )}

    </group>
  );
};
