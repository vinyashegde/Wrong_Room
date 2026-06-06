import { useState, useEffect, useRef, useTransition } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer, Vignette, Noise, Bloom } from '@react-three/postprocessing';
import { Apartment } from './components/Apartment';
import { PlayerController } from './components/PlayerController';
import { ANOMALIES, getObjectNormalDescription, getObjectName } from './constants/anomalies';
import { audio } from './utils/audio';
import type { GameState } from './types/game';

const INITIAL_STATE: GameState = {
  day: 1,
  status: 'start',
  activeAnomalyId: 'none',
  reportedAnomalyId: null,
  inspectingId: null,
  isPointerLocked: false,
  jumpscareActive: false,
  subtitleText: '',
  subtitleActive: false,
  subtitleColorClass: 'normal',
};

export default function App() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [isMuted, setIsMuted] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const [sanity, setSanity] = useState(100);
  const [displayedSubtitle, setDisplayedSubtitle] = useState('');
  const [mouseSensitivity, setMouseSensitivity] = useState(1.0);
  const [crtEnabled, setCrtEnabled] = useState(true);
  
  // Mobile touch compatibility states & refs
  const [isMobile, setIsMobile] = useState(false);
  const [mobilePaused, setMobilePaused] = useState(false);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const joystickVector = useRef({ x: 0, z: 0 });
  const touchLookDelta = useRef({ x: 0, y: 0 });
  const joystickStartTouch = useRef<{ x: number, y: number } | null>(null);
  const lookStartTouch = useRef<{ x: number, y: number } | null>(null);
  const joystickTouchId = useRef<number | null>(null);
  const lookTouchId = useRef<number | null>(null);
  const joystickLimit = 50; // max drag radius in pixels

  const subtitleTimeoutRef = useRef<any>(null);
  const [, startTransition] = useTransition();

  // Mobile device and touch capability detection
  useEffect(() => {
    const checkMobile = () => {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const isSmall = window.innerWidth <= 768;
      setIsMobile(isTouch || isSmall);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Synthetic keyboard event dispatcher for mobile actions
  const dispatchKey = (key: string) => {
    const event = new KeyboardEvent('keydown', { key: key });
    window.dispatchEvent(event);
  };

  const handleJoystickTouchStart = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    joystickTouchId.current = touch.identifier;
    joystickStartTouch.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleJoystickTouchMove = (e: React.TouchEvent) => {
    if (joystickTouchId.current === null) return;
    let activeTouch: React.Touch | null = null;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === joystickTouchId.current) {
        activeTouch = e.touches[i];
        break;
      }
    }
    if (!activeTouch || !joystickStartTouch.current) return;
    
    const dx = activeTouch.clientX - joystickStartTouch.current.x;
    const dy = activeTouch.clientY - joystickStartTouch.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    let moveX = dx;
    let moveY = dy;
    
    if (dist > joystickLimit) {
      moveX = (dx / dist) * joystickLimit;
      moveY = (dy / dist) * joystickLimit;
    }
    
    setJoystickPos({ x: moveX, y: moveY });
    
    // Normalize and translate coordinates: dy < 0 (drag up) is positive Z (move forward)
    joystickVector.current.x = moveX / joystickLimit;
    joystickVector.current.z = -moveY / joystickLimit;
  };

  const handleJoystickTouchEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joystickTouchId.current) {
        joystickTouchId.current = null;
        joystickStartTouch.current = null;
        setJoystickPos({ x: 0, y: 0 });
        joystickVector.current = { x: 0, z: 0 };
        break;
      }
    }
  };

  const handleLookTouchStart = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    lookTouchId.current = touch.identifier;
    lookStartTouch.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleLookTouchMove = (e: React.TouchEvent) => {
    if (lookTouchId.current === null) return;
    let activeTouch: React.Touch | null = null;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === lookTouchId.current) {
        activeTouch = e.touches[i];
        break;
      }
    }
    if (!activeTouch || !lookStartTouch.current) return;
    
    const dx = activeTouch.clientX - lookStartTouch.current.x;
    const dy = activeTouch.clientY - lookStartTouch.current.y;
    
    touchLookDelta.current.x += dx;
    touchLookDelta.current.y += dy;
    
    lookStartTouch.current = { x: activeTouch.clientX, y: activeTouch.clientY };
  };

  const handleLookTouchEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
        lookStartTouch.current = null;
        break;
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '`') {
        setDebugMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 1. Tension Drone start/stop based on game status
  useEffect(() => {
    if (state.status === 'playing') {
      audio.startTensionDrone();
    } else {
      audio.stopTensionDrone();
    }
    return () => {
      audio.stopTensionDrone();
    };
  }, [state.status]);

  // 2. Dynamic Heartbeat synthesis loop based on player sanity
  useEffect(() => {
    if (state.status !== 'playing' || isMuted) return;

    // BPM scales from 60 (at 100% sanity) up to 140 (at 0% sanity)
    const bpm = 140 - (sanity / 100) * 80;
    const intervalMs = (60 / bpm) * 1000;

    const playStep = () => {
      // Volume increases dynamically as sanity decreases
      const vol = 0.2 + (1.0 - sanity / 100) * 0.6;
      audio.playHeartbeatStep(vol);
    };

    playStep();
    const intervalId = setInterval(playStep, intervalMs);

    return () => clearInterval(intervalId);
  }, [state.status, sanity, isMuted]);

  // 3. Subtitle Typewriter text animation with sound clicks
  useEffect(() => {
    if (!state.subtitleActive) {
      setDisplayedSubtitle('');
      return;
    }
    setDisplayedSubtitle('');
    let idx = 0;
    const text = state.subtitleText;
    const timer = setInterval(() => {
      if (idx < text.length) {
        setDisplayedSubtitle((prev) => prev + text.charAt(idx));
        if (text.charAt(idx) !== ' ' && !isMuted) {
          audio.playTypewriterKey();
        }
        idx++;
      } else {
        clearInterval(timer);
      }
    }, 20);

    return () => clearInterval(timer);
  }, [state.subtitleText, state.subtitleActive, isMuted]);

  const handleSanityDamage = (amount: number) => {
    if (state.jumpscareActive || state.status !== 'playing') return;
    setSanity((prev) => {
      const next = Math.max(prev - amount, 0);
      if (next === 0 && prev > 0) {
        triggerJumpscare('Your sanity collapsed. The room consumed your mind.');
      }
      return next;
    });
  };

  // Pick a random anomaly excluding a specific one (to avoid repeating back-to-back)
  const pickRandomAnomaly = (excludeId: string | 'none'): string => {
    const pool = ANOMALIES.filter((a) => a.id !== excludeId);
    if (pool.length === 0) return 'none';
    const index = Math.floor(Math.random() * pool.length);
    return pool[index].id;
  };

  // Start the game
  const startGame = () => {
    audio.init();
    audio.setMute(isMuted);
    audio.playDoorCreak();
    setSanity(100);
    
    // Day 1 has NO anomaly
    setState({
      ...INITIAL_STATE,
      day: 1,
      status: 'transitioning',
      activeAnomalyId: 'none',
    });
  };

  // Toggle Mute
  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audio.setMute(nextMuted);
  };

  // Handle Raycast hover state
  const handleHover = (objectId: string | null) => {
    setState((prev) => ({
      ...prev,
      inspectingId: objectId,
    }));
  };

  // Display subtitle narration
  const triggerSubtitle = (text: string, isAnomaly = false) => {
    if (subtitleTimeoutRef.current) {
      clearTimeout(subtitleTimeoutRef.current);
    }

    setState((prev) => ({
      ...prev,
      subtitleText: text,
      subtitleActive: true,
      subtitleColorClass: isAnomaly ? 'anomaly-found' : 'normal',
    }));

    subtitleTimeoutRef.current = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        subtitleActive: false,
      }));
    }, 4500);
  };

  // Handle pointer lock state
  const handleLockChange = (locked: boolean) => {
    setState((prev) => ({
      ...prev,
      isPointerLocked: locked,
    }));
  };

  // Progress to the next day
  const triggerNextDay = () => {
    const nextDay = state.day + 1;
    
    if (nextDay > 10) {
      // VICTORY! Escaped the room loop
      audio.stopAmbience();
      setState((prev) => ({
        ...prev,
        status: 'victory',
        isPointerLocked: false,
      }));
      return;
    }

    audio.playDoorCreak();
    // Prepare next day state
    setState((prev) => ({
      ...prev,
      status: 'transitioning',
      isPointerLocked: false,
    }));
  };

  // Execute transition logic (fade animation delay)
  useEffect(() => {
    if (state.status === 'transitioning') {
      const timer = setTimeout(() => {
        startTransition(() => {
          setState((prev) => {
            // Day 10 has NO anomaly (symbolic final walk-out door)
            // Day 1 has NO anomaly
            const isNormalDay = prev.day === 1 || prev.day === 10;
            const newAnomaly = isNormalDay ? 'none' : pickRandomAnomaly(prev.activeAnomalyId);

            console.log(`[Day ${prev.day}] Active Anomaly: ${newAnomaly}`);

            return {
              ...prev,
              status: 'playing',
              activeAnomalyId: newAnomaly,
              reportedAnomalyId: null,
              inspectingId: null,
              subtitleText: prev.day === 1 
                ? 'Day 1. Everything feels normal... I should check around and exit.' 
                : prev.day === 10
                  ? 'Day 10. The front door feels light. I think it is open.'
                  : `Day ${prev.day}. I woke up again... Did something change?`,
              subtitleActive: true,
              subtitleColorClass: 'normal',
            };
          });
        });
      }, 2500); // 2.5s fade-in transition screen

      return () => clearTimeout(timer);
    }
  }, [state.status, state.day]);

  // Handle object inspection (E Key)
  const handleInspect = (objectId: string) => {
    // If it's the exit door
    if (objectId === 'exit_door') {
      // Day 1 exit: progress directly
      if (state.day === 1) {
        audio.playSuccess();
        triggerSubtitle('The exit is unlocked. Moving forward...');
        setTimeout(() => triggerNextDay(), 1200);
        return;
      }

      // Day 10 exit: Victory!
      if (state.day === 10) {
        audio.playSuccess();
        triggerSubtitle('The door opens to a bright light... I am finally out.');
        setTimeout(() => triggerNextDay(), 1200);
        return;
      }

      // Day 2-9 exit checks
      if (state.reportedAnomalyId !== null) {
        // Correctly reported
        audio.playSuccess();
        triggerSubtitle('The lock clicks open. The loop progresses.');
        setTimeout(() => triggerNextDay(), 1200);
      } else {
        // Tried to exit WITHOUT reporting the active anomaly -> JUMPSCARE!
        triggerJumpscare('You left with an active anomaly... WRONG ROOM.');
      }
      return;
    }

    // For any other household object:
    // Determine description: normal or anomaly
    const isThisTheAnomaly = state.activeAnomalyId !== 'none' && state.activeAnomalyId.startsWith(objectId);
    
    if (isThisTheAnomaly) {
      // Find the anomaly definition
      const anomaly = ANOMALIES.find((a) => a.id === state.activeAnomalyId);
      triggerSubtitle(anomaly ? anomaly.description : 'Something feels wrong about this.', true);
    } else {
      // Normal description
      const desc = getObjectNormalDescription(objectId);
      triggerSubtitle(desc, false);
    }
  };

  // Handle object reporting (R Key)
  const handleReport = (objectId: string) => {
    if (state.status !== 'playing') return;

    // Check if the reported object is the target of the active anomaly
    const isThisTheAnomaly = state.activeAnomalyId !== 'none' && state.activeAnomalyId.startsWith(objectId);

    if (isThisTheAnomaly) {
      // CORRECT REPORT!
      audio.playSuccess();
      setState((prev) => ({
        ...prev,
        reportedAnomalyId: prev.activeAnomalyId,
      }));
      triggerSubtitle('CORRECT! Anomaly identified and secured. The exit is now unlocked.', false);
    } else {
      // INCORRECT REPORT -> JUMPSCARE!
      triggerJumpscare(`False report. There is nothing wrong with the ${getObjectName(objectId)}.`);
    }
  };

  // Trigger jumpscare and reset game state
  const triggerJumpscare = (reason: string) => {
    audio.playJumpscare();
    setState((prev) => ({
      ...prev,
      jumpscareActive: true,
      isPointerLocked: false,
    }));

    // Pause on red screen before switching to gameover
    setTimeout(() => {
      setState((prev) => ({
        ...prev,
        jumpscareActive: false,
        status: 'gameover',
        subtitleText: reason,
        subtitleActive: true,
      }));
    }, 1200);
  };

  return (
    <div className="game-container">
      {/* Portrait warning overlay for mobile devices */}
      <div className="portrait-warning-overlay">
        <div className="portrait-warning-content">
          <div className="portrait-warning-icon">🔄</div>
          <h2>ROTATE YOUR SCREEN</h2>
          <p>Please rotate your device to landscape mode to enter the loop.</p>
        </div>
      </div>

      {/* CRT scanlines and vignette effect */}
      {crtEnabled && <div className="crt-overlay" />}
      {crtEnabled && <div className="crt-vignette" />}

      {/* Red Jumpscare flash screen */}
      <div className={`jumpscare-overlay ${state.jumpscareActive ? 'active' : ''}`}>
        <div className="jumpscare-image">👁</div>
      </div>

      {/* ========================================================
          HUD INTERFACE
          ======================================================== */}
      {state.status === 'playing' && (
        <div className="hud-container">
          <div className="hud-top">
            <div className="day-counter">DAY {state.day === 10 ? 'X (ESCAPE)' : state.day}</div>
            
            {/* Sanity Bar Header HUD */}
            <div className="sanity-hud-container">
              <span className="sanity-label">SANITY:</span>
              <div className="sanity-bar-bg">
                <div 
                  className={`sanity-bar-fill ${sanity < 35 ? 'panic' : ''}`} 
                  style={{ width: `${sanity}%` }} 
                />
              </div>
              <span className={`sanity-pct-text ${sanity < 35 ? 'panic' : ''}`}>
                {Math.round(sanity)}%
              </span>
            </div>

            {isMobile && (
              <button 
                className="mobile-settings-btn"
                onClick={() => setMobilePaused(true)}
              >
                ⚙️ Settings
              </button>
            )}

            {debugMode && (
              <div style={{
                color: '#ff3333', 
                border: '1px solid rgba(255, 51, 51, 0.4)', 
                background: 'rgba(20, 5, 5, 0.9)', 
                padding: '12px 18px', 
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                borderRadius: '4px',
                textAlign: 'left',
                boxShadow: '0 4px 15px rgba(255, 0, 0, 0.2)',
                pointerEvents: 'auto'
              }}>
                <div style={{ fontWeight: 'bold', color: '#ff3333', marginBottom: '4px', letterSpacing: '1px' }}>DEVELOPER DEBUG MODE</div>
                <div>Active Anomaly: <span style={{ color: '#fff', textDecoration: 'underline' }}>{state.activeAnomalyId}</span></div>
                {state.activeAnomalyId !== 'none' && (
                  <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '4px' }}>
                    Target object: <strong>{getObjectName(state.activeAnomalyId.split('_')[0])}</strong>
                  </div>
                )}
              </div>
            )}
            
            {/* HUD Audio settings & Controls info */}
            <div className="hud-controls">
              <div>WASD - Move | Mouse - Look</div>
              <div>[E] - Inspect Object</div>
              <div>[R] - Report Anomaly</div>
              <div style={{ color: '#ff3333', fontSize: '0.75rem', marginTop: '4px', fontWeight: 'bold' }}>[~] Toggle Debug Mode</div>
              <button 
                onClick={toggleMute} 
                style={{
                  background: 'none', border: 'none', color: isMuted ? '#ff3333' : '#32cd32',
                  cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', marginTop: '6px',
                  textDecoration: 'underline'
                }}
              >
                Audio: {isMuted ? 'MUTED' : 'ON'}
              </button>
            </div>
          </div>

          {/* Context Prompt in center of screen */}
          {(state.isPointerLocked || isMobile) && state.inspectingId && (
            <div className={`hud-center-prompt visible`}>
              <div>{getObjectName(state.inspectingId)}</div>
              <div style={{ fontSize: '0.75rem', marginTop: '4px', opacity: 0.8 }}>
                {!isMobile ? (
                  <>
                    <span className="key-e">E</span> Inspect
                    {state.inspectingId !== 'exit_door' && (
                      <>
                        <span style={{ margin: '0 8px' }}>|</span>
                        <span className="key-r">R</span> Report
                      </>
                    )}
                  </>
                ) : (
                  <div>Use on-screen buttons to interact</div>
                )}
              </div>
            </div>
          )}

          {/* Narration subtitle box */}
          {/* Narration subtitle box */}
          <div className="hud-bottom">
            {state.subtitleActive && (
              <div className="subtitle-box">
                <span className={`subtitle-text ${state.subtitleColorClass}`}>
                  {displayedSubtitle}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reticle Crosshair */}
      {state.status === 'playing' && (state.isPointerLocked || isMobile) && (
        <div className={`crosshair ${state.inspectingId ? 'hovering' : ''}`} />
      )}

      {/* ========================================================
          3D VIEWPORT (CANVAS)
          ======================================================== */}
      {(state.status === 'playing' || state.status === 'transitioning') && (
        <div className="canvas-container">
          <Canvas shadows={{ type: THREE.PCFShadowMap }} camera={{ fov: 70, near: 0.1, far: 25 }}>
            <Apartment 
              activeAnomalyId={state.reportedAnomalyId ? 'none' : state.activeAnomalyId} 
              onSanityDamage={handleSanityDamage}
            />
            <PlayerController
              isEnabled={state.status === 'playing' && !mobilePaused}
              onHover={handleHover}
              onInspect={handleInspect}
              onReport={handleReport}
              onLockChange={handleLockChange}
              pointerSpeed={mouseSensitivity}
              isMobile={isMobile}
              joystickVector={joystickVector}
              touchLookDelta={touchLookDelta}
            />
            {/* Spooky Analog Post-processing */}
            <EffectComposer>
              <Vignette eskil={false} offset={0.35} darkness={0.9} />
              <Noise opacity={0.05 + (1.0 - sanity / 100) * 0.12} />
              <Bloom intensity={0.4} luminanceThreshold={0.25} luminanceSmoothing={0.9} />
            </EffectComposer>
          </Canvas>
        </div>
      )}

      {/* ========================================================
          POINTER LOCK RESTRICTION SCREEN (PAUSE)
          ======================================================== */}
      {state.status === 'playing' && ((!state.isPointerLocked && !isMobile) || (isMobile && mobilePaused)) && (
        <div 
          className="fullscreen-overlay pointerlock-overlay"
          onClick={() => {
            if (isMobile) {
              setMobilePaused(false);
            } else {
              // PointerLockControls in Drei automatically grabs when clicked
              const canvasEl = document.querySelector('canvas');
              if (canvasEl) canvasEl.click();
            }
          }}
        >
          <div className="pointerlock-card" onClick={(e) => e.stopPropagation()}>
            <h2>{isMobile ? 'LOOP PAUSED' : 'LOOP SUSPENDED'}</h2>
            <p>{isMobile ? 'Touch controls and look settings.' : 'Your mouse cursor is free.'}</p>
            
            {/* Pause Settings Menu */}
            <div className="pause-settings-menu">
              <h4 style={{ color: 'var(--color-red-bright)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Controls & Settings</h4>
              
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', marginBottom: '6px' }}>
                  {isMobile ? 'Look Sensitivity' : 'Mouse Sensitivity'}: {mouseSensitivity.toFixed(1)}
                </label>
                <input 
                  type="range" 
                  min="0.2" 
                  max="3.0" 
                  step="0.1" 
                  value={mouseSensitivity} 
                  onChange={(e) => setMouseSensitivity(parseFloat(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--color-red)', cursor: 'pointer' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px' }}>
                <span>CRT Retro Scanlines:</span>
                <button 
                  onClick={() => setCrtEnabled(prev => !prev)}
                  style={{
                    background: crtEnabled ? 'var(--color-red)' : '#333',
                    border: '1px solid var(--color-border)',
                    color: '#fff',
                    padding: '6px 14px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    fontSize: '0.8rem',
                    letterSpacing: '1px'
                  }}
                >
                  {crtEnabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            </div>

            <div 
              className="click-to-start"
              onClick={() => {
                if (isMobile) {
                  setMobilePaused(false);
                } else {
                  const canvasEl = document.querySelector('canvas');
                  if (canvasEl) canvasEl.click();
                }
              }}
              style={{ cursor: 'pointer' }}
            >
              CLICK HERE TO RESUME
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TRANSITION SCREEN (DAY FADE OUT/IN)
          ======================================================== */}
      <div className={`fullscreen-overlay transition-overlay ${state.status === 'transitioning' ? 'visible' : ''}`}>
        <div className="transition-text">
          {state.day === 10 ? 'DAY X' : `DAY 0${state.day}`}
        </div>
      </div>

      {/* ========================================================
          SCREENS (START, GAMEOVER, VICTORY)
          ======================================================== */}
      {/* 1. Start Screen */}
      {state.status === 'start' && (
        <div className="fullscreen-overlay">
          <h1 className="menu-title">WRONG ROOM</h1>
          <p className="menu-subtitle">Observation Loop Escape</p>
          
          <div className="menu-card">
            <h3>Rules of the Apartment</h3>
            <p>You wake up inside the same room every day. There is only one door.</p>
            <p>
              On <strong>Day 1</strong>, the room is normal. Memorize it.
            </p>
            <p>
              From <strong>Day 2 to 9</strong>, exactly <strong>one anomaly</strong> will appear.
            </p>
            <ul className="instructions-list">
              <li>Walk around using <strong>WASD / Arrows</strong> and look with your <strong>Mouse</strong>.</li>
              <li>Hover over objects and press <strong>[E]</strong> to Inspect them and read descriptions.</li>
              <li>If you notice a change, press <strong>[R]</strong> on it to Report the anomaly.</li>
              <li>Once you report the anomaly correctly, you may exit through the <strong>Door</strong>.</li>
              <li>If you report a normal object, or try to leave without reporting... you restart at <strong>Day 1</strong>.</li>
            </ul>
          </div>

          <button className="horror-btn" onClick={startGame}>
            ENTER THE LOOP
          </button>
          
          <div style={{ marginTop: '20px' }}>
            <button 
              onClick={toggleMute} 
              style={{
                background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: isMuted ? '#ff3333' : '#ccc',
                cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', padding: '6px 12px', borderRadius: '4px'
              }}
            >
              Sound Effects: {isMuted ? 'OFF' : 'ON'}
            </button>
          </div>
        </div>
      )}

      {/* 2. Game Over Screen */}
      {state.status === 'gameover' && (
        <div className="fullscreen-overlay">
          <h1 className="game-title-large gameover">WRONG ROOM</h1>
          <p className="game-desc">
            The space distorted... 
            {state.subtitleText && (
              <>
                <br />
                <span className="highlight">Reason: {state.subtitleText}</span>
              </>
            )}
            <br />
            You woke up back on Day 1. The layout has changed.
          </p>
          <button className="horror-btn" onClick={startGame}>
            WAKE UP AGAIN
          </button>
        </div>
      )}

      {/* 3. Victory Screen */}
      {state.status === 'victory' && (
        <div className="fullscreen-overlay" style={{ background: 'radial-gradient(#1a1a1a, #000)' }}>
          <h1 className="game-title-large victory">ESCAPED</h1>
          <p className="game-desc" style={{ color: '#fff', fontSize: '1.25rem' }}>
            You completed 10 Days in the loop.
            <br />
            You observed every anomaly, kept your sanity, and found the correct door.
            <br />
            You are finally free from the room.
          </p>
          <button className="horror-btn" onClick={() => setState(INITIAL_STATE)}>
            RETURN TO START
          </button>
        </div>
      )}
      {/* ========================================================
          MOBILE VIRTUAL CONTROLS OVERLAY
          ======================================================== */}
      {state.status === 'playing' && isMobile && (
        <div className="mobile-controls-overlay" onTouchStart={(e) => e.preventDefault()}>
          {/* Look dragging zone (right side screen) */}
          <div 
            className="mobile-look-touchzone"
            onTouchStart={(e) => {
              e.stopPropagation();
              handleLookTouchStart(e);
            }}
            onTouchMove={(e) => {
              e.stopPropagation();
              handleLookTouchMove(e);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              handleLookTouchEnd(e);
            }}
          />

          {/* Virtual Joystick zone (bottom left screen) */}
          <div 
            className="mobile-joystick-zone"
            onTouchStart={(e) => {
              e.stopPropagation();
              handleJoystickTouchStart(e);
            }}
            onTouchMove={(e) => {
              e.stopPropagation();
              handleJoystickTouchMove(e);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              handleJoystickTouchEnd(e);
            }}
          >
            <div className="mobile-joystick-base">
              <div 
                className="mobile-joystick-stick" 
                style={{ transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)` }} 
              />
            </div>
          </div>

          {/* Action buttons panel (bottom right screen) */}
          <div className="mobile-actions-panel" onTouchStart={(e) => e.stopPropagation()}>
            <button 
              className="mobile-action-btn inspect-btn"
              onTouchStart={(e) => {
                e.stopPropagation();
                e.preventDefault();
                dispatchKey('e');
              }}
            >
              👁 Inspect
            </button>
            {state.inspectingId !== 'exit_door' && (
              <button 
                className="mobile-action-btn report-btn"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  dispatchKey('r');
                }}
              >
                ⚠️ Report
              </button>
            )}
            <button 
              className="mobile-action-btn light-btn"
              onTouchStart={(e) => {
                e.stopPropagation();
                e.preventDefault();
                dispatchKey('f');
              }}
            >
              🔦 Light
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
