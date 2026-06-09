import { useFrame, useThree } from '@react-three/fiber';
import { DeviceOrientationControls, Sphere, Icosahedron, Torus, Octahedron, Sparkles, Box, Cone, Dodecahedron } from '@react-three/drei';
import { useGameStore, EnemyType, CapsuleType, EnemyProjectileType, ParticleType, PlayerBotType } from '../lib/store';
import { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { audio } from '../lib/audio';

// Fallback desktop controls if gyro is not available
function MouseControls() {
  const { camera, gl } = useThree();
  const euler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const isDragging = useRef(false);
  const previousMouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseDown = () => (isDragging.current = true);
    const handleMouseUp = () => (isDragging.current = false);
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const movementX = e.movementX || e.clientX - previousMouse.current.x;
      const movementY = e.movementY || e.clientY - previousMouse.current.y;
      
      euler.current.y -= movementX * 0.005;
      euler.current.x -= movementY * 0.005;
      // Clamp pitch
      euler.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.current.x));
      
      camera.quaternion.setFromEuler(euler.current);
      previousMouse.current = { x: e.clientX, y: e.clientY };
    };

    const canvas = gl.domElement;
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [camera, gl.domElement]);

  return null;
}

function Enemy({ enemy }: { enemy: EnemyType }) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.lookAt(0, 0, 0);
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 2;
      coreRef.current.rotation.x += delta;
      
      // Damage flash effect
      const mat = coreRef.current.material as THREE.MeshStandardMaterial;
      if (mat && mat.emissiveIntensity > 0.5 && enemy.kind !== 'boss') {
         mat.emissiveIntensity = Math.max(0.5, mat.emissiveIntensity - delta * 5);
      }
      if (mat && mat.emissiveIntensity > 1.0 && enemy.kind === 'boss') {
         mat.emissiveIntensity = Math.max(1.0, mat.emissiveIntensity - delta * 5);
      }
    }
    if (ring1Ref.current && ring2Ref.current) {
      const speedMult = enemy.kind === 'fast' ? 2 : 1;
      ring1Ref.current.rotation.z -= delta * 3 * speedMult;
      ring2Ref.current.rotation.z += delta * 4 * speedMult;
    }
  });

  useEffect(() => {
    // Flash on health change
    if (coreRef.current) {
       const mat = coreRef.current.material as THREE.MeshStandardMaterial;
       mat.emissiveIntensity = 2.0; 
    }
  }, [enemy.health]);

  const scale = enemy.kind === 'boss' ? 3 : enemy.kind === 'armored' ? 1.5 : 1;
  const hpRatio = enemy.health / enemy.maxHealth;
  const damagedColor = hpRatio < 0.5 ? '#991b1b' : '#ef4444';

  return (
    <group ref={groupRef} position={enemy.position} scale={[scale, scale, scale]}>
      {enemy.kind !== 'boss' && <Sphere args={[2.5, 8, 8]} visible={false} userData={{ type: 'enemy', id: enemy.id }} />}
      {enemy.kind === 'boss' && <Sphere args={[1.5, 8, 8]} visible={false} userData={{ type: 'enemy', id: enemy.id }} />}
      
      {/* NORMAL */}
      {enemy.kind === 'normal' && (
        <>
          <Icosahedron ref={coreRef} args={[1, 0]}>
            <meshStandardMaterial color={damagedColor} roughness={0.4} emissive="#7f1d1d" emissiveIntensity={0.5} />
          </Icosahedron>
          <Torus ref={ring1Ref} args={[1.6, 0.1, 8, 24]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#f87171" emissive="#dc2626" />
          </Torus>
          <Torus ref={ring2Ref} args={[1.6, 0.1, 8, 24]} rotation={[0, Math.PI / 2, 0]}>
            <meshStandardMaterial color="#f87171" emissive="#dc2626" />
          </Torus>
        </>
      )}

      {/* FAST */}
      {enemy.kind === 'fast' && (
        <Cone ref={coreRef} args={[1, 2.5, 8]} rotation={[Math.PI / 2, 0, 0]}>
           <meshStandardMaterial color="#f97316" roughness={0.2} emissive="#c2410c" emissiveIntensity={0.8} />
        </Cone>
      )}

      {/* SHOOTER */}
      {enemy.kind === 'shooter' && (
         <>
           <Box ref={coreRef} args={[1.5, 1.5, 1.5]}>
              <meshStandardMaterial color="#a855f7" roughness={0.5} emissive="#6b21a8" emissiveIntensity={0.5} />
           </Box>
           <Torus ref={ring1Ref} args={[2.0, 0.1, 8, 24]}>
             <meshStandardMaterial color="#d8b4fe" emissive="#9333ea" />
           </Torus>
         </>
      )}

      {/* ARMORED */}
      {enemy.kind === 'armored' && (
         <Dodecahedron ref={coreRef} args={[1.2]}>
            <meshStandardMaterial color="#64748b" roughness={0.8} metalness={0.8} emissive="#334155" emissiveIntensity={0.3} />
         </Dodecahedron>
      )}

      {/* BOSS */}
      {enemy.kind === 'boss' && (
         <>
          <Icosahedron ref={coreRef} args={[1, 1]}>
            <meshStandardMaterial color={damagedColor} roughness={0.3} emissive="#b91c1c" emissiveIntensity={1.0} />
          </Icosahedron>
          {/* Weak Points */}
          {[
             [1.6, 0, 0], [-1.6, 0, 0], [0, 1.6, 0], [0, -1.6, 0]
          ].map((pos, idx) => (
             <Sphere key={idx} args={[0.4, 8, 8]} position={pos as [number, number, number]} userData={{ type: 'enemy_weakpoint', id: enemy.id, index: idx }} visible={true}>
                <meshStandardMaterial 
                   color={enemy.weakPointIndex === idx ? "#fbbf24" : "#4b5563"} 
                   emissive={enemy.weakPointIndex === idx ? "#f59e0b" : "#1f2937"} 
                   emissiveIntensity={enemy.weakPointIndex === idx ? 2 : 0.2} 
                />
             </Sphere>
          ))}
          <Torus ref={ring1Ref} args={[1.8, 0.15, 8, 24]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#fca5a5" emissive="#ef4444" />
          </Torus>
          <Torus ref={ring2Ref} args={[2.2, 0.15, 8, 24]} rotation={[0, Math.PI / 2, 0]}>
            <meshStandardMaterial color="#fca5a5" emissive="#ef4444" />
          </Torus>
         </>
      )}
    </group>
  );
}

function EnemyProjectile({ proj }: { proj: EnemyProjectileType }) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (meshRef.current) {
       meshRef.current.rotation.x += delta * 10;
       meshRef.current.rotation.y += delta * 10;
    }
  });

  const isHoming = proj.kind === 'homing';
  const isFast = proj.kind === 'fast';

  return (
    <group position={proj.position}>
      <Octahedron ref={meshRef} args={[isFast ? 0.3 : 0.5]}>
         <meshStandardMaterial 
            color={isHoming ? "#f43f5e" : (isFast ? "#06b6d4" : "#a855f7")} 
            emissive={isHoming ? "#e11d48" : (isFast ? "#0891b2" : "#9333ea")} 
            emissiveIntensity={3} 
         />
      </Octahedron>
    </group>
  );
}

function ParticleSystem({ particles }: { particles: ParticleType[] }) {
   if (particles.length === 0) return null;
   
   return (
      <>
         {particles.map(p => {
            const scale = Math.max(0, 1 - (p.life / p.maxLife));
            return (
               <mesh key={p.id} position={p.position} scale={[scale, scale, scale]}>
                  <boxGeometry args={[0.4, 0.4, 0.4]} />
                  <meshBasicMaterial color={p.color} transparent opacity={scale} />
               </mesh>
            );
         })}
      </>
   );
}

function Capsule({ capsule }: { capsule: CapsuleType }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.02;
      meshRef.current.rotation.x += 0.01;
      meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 2) * 0.01;
    }
  });

  return (
    <group position={capsule.position}>
      <Sphere args={[2, 8, 8]} visible={false} userData={{ type: 'capsule', id: capsule.id }} />
      <Octahedron ref={meshRef} args={[1]}>
        <meshStandardMaterial color="#3b82f6" emissive="#1d4ed8" emissiveIntensity={2} roughness={0.1} wireframe={true} />
      </Octahedron>
      <Sparkles count={30} scale={2.5} size={3} speed={0.4} color="#60a5fa" opacity={0.8} />
    </group>
  );
}

function BotPlayer({ bot }: { bot: PlayerBotType }) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (meshRef.current && !bot.isDead) {
      meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 3) * 0.02;
    }
  });

  if (bot.isDead) return null;

  return (
    <group position={bot.position}>
      <Box ref={meshRef} args={[1, 2, 1]}>
        <meshStandardMaterial color="#8b5cf6" roughness={0.3} metalness={0.5} />
      </Box>
    </group>
  );
}

export function GameScene() {
  const { enemies, capsules, enemyProjectiles, particles, bots, status, screenShakeIntensity, updatePositions, hitEnemy, hitCapsule, bullets, shoot, playerPosition, setPlayerPosition, moveVector, mode } = useGameStore();
  const { camera, scene } = useThree();

  const [hasGyro, setHasGyro] = useState<{ granted?: boolean; available: boolean }>({ available: true });
  const [flash, setFlash] = useState(0);
  
  // We check if gyro is available
  useEffect(() => {
    if (typeof window.DeviceOrientationEvent !== 'undefined' && typeof (window.DeviceOrientationEvent as any).requestPermission === 'function') {
      // iOS 13+ requires permission, which must be triggered by a user action.
      // We will handle the request externally and just fall back to drag if not granted.
      // Here we just note that it might need permission.
    } else if (window.DeviceOrientationEvent) {
      // Android / Older iOS
    } else {
      setHasGyro({ available: false });
    }
  }, []);

  useFrame((state, delta) => {
    if (status === 'playing') {
      // Player Movement Logic based on camera direction
      let currentPos = [...playerPosition] as Vector3Arr;
      if (moveVector.x !== 0 || moveVector.y !== 0) {
        const speed = 10 * delta;
        // moveVector.y is pushing forwards, moveVector.x is moving right
        // We move relatively to the camera's Y axis rotation
        const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
        const dir = new THREE.Vector3(moveVector.x, 0, -moveVector.y).applyEuler(new THREE.Euler(0, euler.y, 0));
        currentPos[0] += dir.x * speed;
        currentPos[2] += dir.z * speed;
        // Keep grounded at y=0 or some height
        setPlayerPosition(currentPos);
      }

      updatePositions(delta);
    }
    
    if (flash > 0) {
      setFlash(Math.max(0, flash - delta * 15));
    }

    const posToUse = useGameStore.getState().playerPosition;

    if (screenShakeIntensity > 0) {
      const offsetX = Math.sin(state.clock.elapsedTime * 40) * Math.cos(state.clock.elapsedTime * 15) * screenShakeIntensity;
      const offsetY = Math.cos(state.clock.elapsedTime * 35) * Math.sin(state.clock.elapsedTime * 20) * screenShakeIntensity;
      camera.position.x = posToUse[0] + offsetX;
      camera.position.y = posToUse[1] + offsetY;
      camera.position.z = posToUse[2];
    } else {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, posToUse[0], 0.1);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, posToUse[1], 0.1);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, posToUse[2], 0.1);
    }
  });

  // Handle shooting globally via click/touch
  useEffect(() => {
    const handleShoot = () => {
      if (status !== 'playing') return;
      // Shoot action reduces bullets
      if (useGameStore.getState().bullets <= 0) return;
      
      shoot();
      setFlash(1);
      if (useGameStore.getState().soundEnabled) audio.playShoot();
      
      // Raycast from center (0,0)
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      
      const intersects = raycaster.intersectObjects(scene.children, true);
      let hitSomething = false;
      
      for (const hit of intersects) {
        if (hit.object.userData?.type === 'enemy') {
          hitEnemy(hit.object.userData.id);
          const state = useGameStore.getState();
          if (state.soundEnabled) {
             const enemyTarget = state.enemies.find(e => e.id === hit.object.userData.id);
             if (enemyTarget && enemyTarget.health <= 10) audio.playExplosion();
             else audio.playHit();
          }
          if (state.hapticsEnabled && typeof navigator.vibrate === 'function') navigator.vibrate([50, 30, 50]);
          hitSomething = true;
          break; // Stop at first hit
        } else if (hit.object.userData?.type === 'capsule') {
          hitCapsule(hit.object.userData.id);
          if (useGameStore.getState().soundEnabled) audio.playPowerup();
          if (useGameStore.getState().hapticsEnabled && typeof navigator.vibrate === 'function') navigator.vibrate([30, 50, 30]);
          hitSomething = true;
          break; // Stop at first hit
        }
      }

      if (!hitSomething) {
         useGameStore.getState().registerMiss();
         if (useGameStore.getState().hapticsEnabled && typeof navigator.vibrate === 'function') navigator.vibrate(20);
      }
    };

    window.addEventListener('touchstart', handleShoot);
    window.addEventListener('mousedown', handleShoot);
    
    return () => {
      window.removeEventListener('touchstart', handleShoot);
      window.removeEventListener('mousedown', handleShoot);
    };
  }, [camera, scene, status, shoot, hitEnemy, hitCapsule]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      
      {/* Fallback drag controls or Gyro */}
      {hasGyro.available ? <DeviceOrientationControls fallback={<MouseControls />} /> : <MouseControls />}

      {/* Render Enemies */}
      {enemies.map((enemy) => (
        <Enemy key={enemy.id} enemy={enemy} />
      ))}

      {/* Render Capsules */}
      {capsules.map((capsule) => (
        <Capsule key={capsule.id} capsule={capsule} />
      ))}
      {/* Render Particles */}
      <ParticleSystem particles={particles} />

      {/* Render Bots */}
      {bots.map((bot) => (
         <BotPlayer key={bot.id} bot={bot} />
      ))}

      {/* Render Enemy Projectiles */}
      {enemyProjectiles.map(pt => (
         <EnemyProjectile key={pt.id} proj={pt} />
      ))}

      {/* Muzzle Flash Overlay Near Camera */}
      {flash > 0 && (
         <mesh position={[playerPosition[0], playerPosition[1], playerPosition[2] - 2]}>
            <ringGeometry args={[1, 1.5, 32]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={flash * 0.5} />
         </mesh>
      )}

      {/* Open Galaxy Environment */}
      {mode === 'open_galaxy' && (
         <group position={[0, -3, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
               <planeGeometry args={[2000, 2000]} />
               <meshStandardMaterial color="#0f172a" roughness={1.0} />
            </mesh>
            <gridHelper args={[2000, 200, '#38bdf8', '#1e293b']} position={[0, 0.01, 0]} />
            
            {/* Procedural structures */}
            {Array.from({ length: 150 }).map((_, i) => {
               const x = Math.sin(i * 133.7) * 400;
               const z = Math.cos(i * 211.3) * 400;
               const h = Math.abs(Math.sin(i)) * 20 + 2;
               return (
                  <Box key={i} args={[2, h, 2]} position={[x, h/2, z]}>
                     <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.2} />
                  </Box>
               );
            })}
         </group>
      )}
    </>
  );
}
