import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import * as THREE from 'three';
import { audio } from '../utils/audio';

// Bounding box interface
interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Bounding boxes for apartment furniture to block player movement
const COLLISION_OBSTACLES: AABB[] = [
  // Bed Area (bottom-left)
  { minX: -5.5, maxX: -3.0, minZ: -7.5, maxZ: -3.5 },
  // Desk & Chair Area (left wall)
  { minX: -5.5, maxX: -3.0, minZ: -3.0, maxZ: -0.5 },
  // Closet Wardrobe (left wall center)
  { minX: -5.5, maxX: -3.8, minZ: 0.5, maxZ: 3.0 },
  // Living Room Sofa Table (right-center)
  { minX: 3.2, maxX: 5.5, minZ: -1.5, maxZ: 1.5 },
  // TV Stand (back wall center)
  { minX: -1.8, maxX: 1.8, minZ: 5.8, maxZ: 7.5 },
  // Kitchen Counter (back-right corner)
  { minX: 2.2, maxX: 5.5, minZ: 3.8, maxZ: 7.5 }
];

// Room boundaries
const ROOM_LIMITS = {
  minX: -5.0,
  maxX: 5.0,
  minZ: -7.0,
  maxZ: 7.0
};

interface PlayerControllerProps {
  onHover: (objectId: string | null) => void;
  onInspect: (objectId: string) => void;
  onReport: (objectId: string) => void;
  onLockChange: (locked: boolean) => void;
  isEnabled: boolean;
  pointerSpeed?: number;
  isMobile?: boolean;
  joystickVector?: React.MutableRefObject<{ x: number; z: number }>;
  touchLookDelta?: React.MutableRefObject<{ x: number; y: number }>;
}

export const PlayerController: React.FC<PlayerControllerProps> = ({
  onHover,
  onInspect,
  onReport,
  onLockChange,
  isEnabled,
  pointerSpeed = 1.0,
  isMobile = false,
  joystickVector,
  touchLookDelta
}) => {
  const { camera, raycaster, scene } = useThree();
  const controlsRef = useRef<any>(null);

  // Keyboard controls state
  const keysPressed = useRef<Record<string, boolean>>({});
  const [isLocked, setIsLocked] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(false);

  const spotlightRef = useRef<THREE.SpotLight>(null);
  const spotlightTargetRef = useRef<THREE.Object3D>(null);
  const [spotlightTarget] = useState(() => new THREE.Object3D());

  // Footstep timing
  const lastStepTime = useRef<number>(0);
  const stepInterval = 0.55; // time in seconds between footsteps

  // Keep a reference to the active hovered ID
  const hoveredIdRef = useRef<string | null>(null);

  // Initialize raycast target list
  const getInteractableObjects = (): THREE.Object3D[] => {
    const targets: THREE.Object3D[] = [];
    scene.traverse((child) => {
      // We look for meshes that have an objectId in their userData
      if (child.isObject3D && child.userData && child.userData.objectId) {
        targets.push(child);
      }
    });
    return targets;
  };

  useEffect(() => {
    // Lock/Unlock events
    const handleLock = () => {
      setIsLocked(true);
      onLockChange(true);
      audio.init();
    };
    const handleUnlock = () => {
      setIsLocked(false);
      onLockChange(false);
    };

    const controls = controlsRef.current;
    if (controls) {
      controls.addEventListener('lock', handleLock);
      controls.addEventListener('unlock', handleUnlock);
    }

    return () => {
      if (controls) {
        controls.removeEventListener('lock', handleLock);
        controls.removeEventListener('unlock', handleUnlock);
      }
    };
  }, [onLockChange]);

  useEffect(() => {
    if (isMobile) {
      setIsLocked(true);
      onLockChange(true);
    }
  }, [isMobile, onLockChange]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isEnabled || !isLocked) return;
      keysPressed.current[e.key.toLowerCase()] = true;

      // Interaction Hotkeys
      if (e.key.toLowerCase() === 'e') {
        if (hoveredIdRef.current) {
          audio.playClick();
          onInspect(hoveredIdRef.current);
        }
      }
      if (e.key.toLowerCase() === 'r') {
        if (hoveredIdRef.current) {
          onReport(hoveredIdRef.current);
        }
      }
      if (e.key.toLowerCase() === 'f') {
        audio.playClick();
        setFlashlightOn((prev) => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isEnabled, isLocked, onInspect, onReport]);

  // Force lock logic on start
  useEffect(() => {
    if (isEnabled && controlsRef.current && !isLocked) {
      // R3F canvas might require user interaction, handled by clicking pointerlock-overlay
    }
  }, [isEnabled, isLocked]);

  // Set player spawn height & position when mounting
  useEffect(() => {
    camera.position.set(0, 1.6, -5.5); // Spawn in front of the bed, eye level 1.6m
    camera.lookAt(0, 1.6, 0);          // Look into the room
  }, [camera]);

  // Check collision for a coordinate
  const checkCollision = (x: number, z: number): boolean => {
    // 1. Boundary Wall checks
    if (x < ROOM_LIMITS.minX || x > ROOM_LIMITS.maxX) return true;
    if (z < ROOM_LIMITS.minZ || z > ROOM_LIMITS.maxZ) return true;

    // 2. Obstacle box checks
    for (const box of COLLISION_OBSTACLES) {
      if (x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ) {
        return true;
      }
    }
    return false;
  };

  useFrame((state, delta) => {
    if (!isLocked || !isEnabled) return;

    // Limit delta time to prevent physics clipping on lag spikes
    const dt = Math.min(delta, 0.1);

    // 1. MOVEMENT CALCULATION
    const moveSpeed = 3.0; // 3 meters per second
    const moveVector = new THREE.Vector3(0, 0, 0);

    if (isMobile && joystickVector) {
      moveVector.x = joystickVector.current.x;
      moveVector.z = joystickVector.current.z;
    } else {
      if (keysPressed.current['w'] || keysPressed.current['arrowup']) {
        moveVector.z += 1;
      }
      if (keysPressed.current['s'] || keysPressed.current['arrowdown']) {
        moveVector.z -= 1;
      }
      if (keysPressed.current['a'] || keysPressed.current['arrowleft']) {
        moveVector.x -= 1;
      }
      if (keysPressed.current['d'] || keysPressed.current['arrowright']) {
        moveVector.x += 1;
      }
    }

    moveVector.normalize();

    // Direction relative to camera horizontal orientation
    const cameraDirection = new THREE.Vector3();
    camera.getWorldDirection(cameraDirection);
    cameraDirection.y = 0; // lock to horizontal plane
    cameraDirection.normalize();

    const cameraRight = new THREE.Vector3();
    cameraRight.crossVectors(cameraDirection, camera.up).normalize();

    const direction = new THREE.Vector3();
    direction.addScaledVector(cameraDirection, moveVector.z);
    direction.addScaledVector(cameraRight, moveVector.x);
    direction.normalize();

    const translation = direction.multiplyScalar(moveSpeed * dt);

    if (translation.lengthSq() > 0) {
      const currentPos = camera.position.clone();
      
      // Separate axis collision check for smooth wall sliding
      let nextX = currentPos.x + translation.x;
      let nextZ = currentPos.z + translation.z;

      if (!checkCollision(nextX, currentPos.z)) {
        camera.position.x = nextX;
      }
      if (!checkCollision(camera.position.x, nextZ)) {
        camera.position.z = nextZ;
      }

      // Footstep Sound Synthesis
      const now = state.clock.getElapsedTime();
      if (now - lastStepTime.current > stepInterval) {
        audio.playFootstep();
        lastStepTime.current = now;
      }
    }

    // Mobile camera touch rotation look
    if (isMobile && touchLookDelta) {
      camera.rotation.order = 'YXZ';
      camera.rotation.y -= touchLookDelta.current.x * 0.003 * pointerSpeed;
      camera.rotation.x -= touchLookDelta.current.y * 0.003 * pointerSpeed;
      camera.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, camera.rotation.x));
      
      // Reset offsets
      touchLookDelta.current.x = 0;
      touchLookDelta.current.y = 0;
    }

    // 2. INTERACTION RAYCASTING (Cast forward from center of screen)
    // Raycaster default setup in R3F casts from camera view when pointer is (0,0)
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const interactables = getInteractableObjects();
    const intersects = raycaster.intersectObjects(interactables, true);

    const maxInteractDistance = 4.2; // max units distance to interact
    let activeId: string | null = null;

    if (intersects.length > 0) {
      const hit = intersects[0];
      if (hit.distance <= maxInteractDistance) {
        // Trace up the scene graph to find objectId in parents if current mesh lacks it
        let currentObj: THREE.Object3D | null = hit.object;
        while (currentObj && (!currentObj.userData || !currentObj.userData.objectId)) {
          currentObj = currentObj.parent;
        }
        if (currentObj && currentObj.userData && currentObj.userData.objectId) {
          activeId = currentObj.userData.objectId;
        }
      }
    }

    if (activeId !== hoveredIdRef.current) {
      hoveredIdRef.current = activeId;
      onHover(activeId);
    }

    // 3. FLASHLIGHT POSITIONING
    if (spotlightRef.current && spotlightTargetRef.current) {
      spotlightRef.current.position.copy(camera.position);
      const forwardVec = new THREE.Vector3();
      camera.getWorldDirection(forwardVec);
      spotlightTargetRef.current.position.copy(camera.position).addScaledVector(forwardVec, 2.0);
      spotlightRef.current.target = spotlightTargetRef.current;
    }
  });

  return (
    <>
      {!isMobile && <PointerLockControls ref={controlsRef} pointerSpeed={pointerSpeed} />}
      <primitive object={spotlightTarget} ref={spotlightTargetRef} />
      {flashlightOn && (
        <spotLight
          ref={spotlightRef}
          castShadow
          intensity={3.0}
          distance={15}
          angle={Math.PI / 6.0}
          penumbra={0.65}
          decay={1.6}
          color="#fffaed"
          shadow-mapSize={[512, 512]}
          shadow-bias={-0.0015}
          target={spotlightTargetRef.current || undefined}
        />
      )}
    </>
  );
};
