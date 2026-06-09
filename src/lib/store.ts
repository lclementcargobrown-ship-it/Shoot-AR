import { create } from 'zustand';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, signIn, signOut, db } from './firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

type Vector3Arr = [number, number, number];

export type EnemyType = {
  id: string;
  position: Vector3Arr;
  speed: number;
};

export type CapsuleType = {
  id: string;
  position: Vector3Arr;
};

export type Difficulty = 'easy' | 'medium' | 'hard';
export type EnemyKind = 'normal' | 'fast' | 'shooter' | 'armored' | 'boss';
export type GameMode = 'survival' | 'time_trial' | 'pvp' | 'open_galaxy';

export type EnemyType = {
  id: string;
  position: Vector3Arr;
  speed: number;
  kind: EnemyKind;
  health: number;
  maxHealth: number;
  lastShot?: number;
  burstCount?: number;
  weakPointIndex?: number;
  weakPointTimer?: number;
};

export type EnemyProjectileType = {
  id: string;
  position: Vector3Arr;
  direction: Vector3Arr;
  speed: number;
  kind?: 'normal' | 'homing' | 'fast';
};

export type ParticleType = {
  id: string;
  position: Vector3Arr;
  color: string;
  life: number;
  maxLife: number;
  velocity: Vector3Arr;
};

export type PlayerBotType = {
  id: string;
  position: Vector3Arr;
  health: number;
  score: number;
  isDead: boolean;
};

interface GameState {
  score: number;
  highScore: number;
  bullets: number;
  health: number;
  level: number;
  enemies: EnemyType[];
  capsules: CapsuleType[];
  enemyProjectiles: EnemyProjectileType[];
  particles: ParticleType[];
  bots: PlayerBotType[];
  status: 'main_menu' | 'start' | 'playing' | 'paused' | 'gameover' | 'levelcomplete';
  mode: GameMode;
  timeRemaining: number;
  playerPosition: Vector3Arr;
  moveVector: { x: number; y: number };
  levelStats: { shotsFired: number; shotsHit: number };
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  screenShakeEnabled: boolean;
  screenShakeIntensity: number;
  difficulty: Difficulty;
  multiplier: number;
  consecutiveHits: number;
  hasPlayedBefore: boolean;
  startLevel: (level: number) => void;
  shoot: () => void;
  hitEnemy: (id: string, isCritical?: boolean) => void;
  hitCapsule: (id: string) => void;
  registerMiss: () => void;
  takeDamage: () => void;
  updatePositions: (delta: number) => void;
  resetGame: () => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
  toggleScreenShake: () => void;
  addScreenShake: (intensity: number) => void;
  setDifficulty: (diff: Difficulty) => void;
  multiplayerMatch: any;
  setMultiplayerMatch: (match: any) => void;
  setMode: (mode: GameMode | string) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  quitToMainMenu: () => void;
  completeTutorial: () => void;
  spawnExplosion: (position: Vector3Arr, color: string) => void;
  setMoveVector: (x: number, y: number) => void;
  setPlayerPosition: (pos: Vector3Arr) => void;
  user: User | null;
  authLoaded: boolean;
  login: () => void;
  logout: () => void;
  syncHighScore: (score: number) => void;
}

const STARTING_BULLETS = 20;
const STARTING_HEALTH = 100;

// Load persisted data
let initialSettings = {
  difficulty: 'medium' as Difficulty,
  sound: true,
  haptics: true,
  shake: true,
  highScore: 0,
  playedBefore: false
};
try {
  const saved = localStorage.getItem('shootar_settings');
  if (saved) initialSettings = { ...initialSettings, ...JSON.parse(saved) };
} catch (e) {
  console.warn("Could not load settings.");
}

function randomPositionRange(minRadius: number, maxRadius: number): Vector3Arr {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos((Math.random() * 2) - 1);
  const r = minRadius + Math.random() * (maxRadius - minRadius);
  
  const x = r * Math.sin(phi) * Math.cos(theta);
  const y = r * Math.sin(phi) * Math.sin(theta);
  const z = r * Math.cos(phi);
  
  return [x, y, z];
}

function generateEnemies(level: number, difficulty: Difficulty): EnemyType[] {
  let countBase = 5;
  let countMult = 3;
  let speedBase = 0.5;
  let speedMult = 0.2;
  
  if (difficulty === 'easy') {
    countBase = 3;
    countMult = 2;
    speedBase = 0.3;
    speedMult = 0.15;
  } else if (difficulty === 'hard') {
    countBase = 7;
    countMult = 4;
    speedBase = 0.7;
    speedMult = 0.3;
  }

  const isBossLevel = level > 0 && level % 5 === 0;

  if (isBossLevel) {
    return [{
      id: `boss-${level}`,
      position: randomPositionRange(25, 35),
      speed: speedBase * 0.5,
      kind: 'boss',
      health: 50 + level * 20,
      maxHealth: 50 + level * 20,
      lastShot: 0,
      weakPointIndex: 0,
      weakPointTimer: 5,
      burstCount: 0
    }];
  }

  const count = countBase + level * countMult;
  return Array.from({ length: count }, (_, i) => {
    let kind: EnemyKind = 'normal';
    let health = 10;
    
    const r = Math.random();
    if (level > 1 && r < 0.2) {
       kind = 'fast';
    } else if (level > 2 && r > 0.8) {
       kind = 'shooter';
    } else if (level > 3 && r > 0.6 && r <= 0.8) {
       kind = 'armored';
       health = 30; // 3 hits
    }

    let eSpeed = speedBase + level * speedMult;
    if (kind === 'fast') eSpeed *= 1.8;
    if (kind === 'armored') eSpeed *= 0.6;
    if (kind === 'shooter') eSpeed *= 0.8;

    return {
      id: `enemy-${i}`,
      position: randomPositionRange(15, 30),
      speed: eSpeed,
      kind,
      health,
      maxHealth: health,
      lastShot: Math.random() * 2 // Stagger shots
    };
  });
}

function generateCapsules(level: number): CapsuleType[] {
  const count = 2 + Math.floor(level / 2);
  return Array.from({ length: count }, (_, i) => ({
    id: `caps-${i}`,
    position: randomPositionRange(8, 25),
  }));
}

export const useGameStore = create<GameState>((set, get) => {
  const saveState = (updates: Partial<GameState>) => {
    set(updates as any);
    const state = get();
    try {
      localStorage.setItem('shootar_settings', JSON.stringify({
         difficulty: state.difficulty,
         sound: state.soundEnabled,
         haptics: state.hapticsEnabled,
         shake: state.screenShakeEnabled,
         highScore: state.highScore,
         playedBefore: state.hasPlayedBefore
      }));
    } catch (e) {}
    
    if (updates.highScore !== undefined) {
      state.syncHighScore(updates.highScore);
    }
  };

  return {
  score: 0,
  highScore: initialSettings.highScore,
  bullets: STARTING_BULLETS,
  health: STARTING_HEALTH,
  level: 1,
  enemies: [],
  capsules: [],
  enemyProjectiles: [],
  particles: [],
  bots: [],
  status: 'main_menu',
  mode: 'survival' as any,
  timeRemaining: 60,
  playerPosition: [0, 0, 0] as Vector3Arr,
  setPlayerPosition: (pos) => set({ playerPosition: pos }),
  moveVector: { x: 0, y: 0 },
  levelStats: { shotsFired: 0, shotsHit: 0 },
  multiplayerMatch: null,
  setMultiplayerMatch: (match) => set({ multiplayerMatch: match }),
  soundEnabled: initialSettings.sound,
  hapticsEnabled: initialSettings.haptics,
  screenShakeEnabled: initialSettings.shake,
  screenShakeIntensity: 0,
  difficulty: initialSettings.difficulty,
  multiplier: 1,
  consecutiveHits: 0,
  hasPlayedBefore: initialSettings.playedBefore,
  user: null,
  authLoaded: false,

  login: async () => {
     await signIn();
  },
  logout: async () => {
     await signOut();
     set({ user: null });
  },
  syncHighScore: async (newScore: number) => {
     const state = get();
     if (!state.user) return;
     const path = `users/${state.user.uid}`;
     try {
       await updateDoc(doc(db, "users", state.user.uid), {
          highScore: newScore
       });
     } catch (e: any) {
       if (e.code === 'not-found') {
          try {
             await setDoc(doc(db, "users", state.user.uid), {
                highScore: newScore,
                totalGames: 1
             });
          } catch(err) {
             handleFirestoreError(err, OperationType.CREATE, path);
          }
       } else {
          handleFirestoreError(e, OperationType.UPDATE, path);
       }
     }
  },

  toggleSound: () => saveState({ soundEnabled: !get().soundEnabled }),
  toggleHaptics: () => saveState({ hapticsEnabled: !get().hapticsEnabled }),
  toggleScreenShake: () => saveState({ screenShakeEnabled: !get().screenShakeEnabled }),
  addScreenShake: (intensity: number) => {
    if (get().screenShakeEnabled) {
      set({ screenShakeIntensity: get().screenShakeIntensity + intensity });
    }
  },
  setDifficulty: (difficulty) => saveState({ difficulty }),
  setMode: (mode) => set({ mode }),
  pauseGame: () => set((state) => (state.status === 'playing' ? { status: 'paused' } : {})),
  resumeGame: () => set((state) => (state.status === 'paused' ? { status: 'playing' } : {})),
  quitToMainMenu: () => set({ status: 'main_menu', score: 0, level: 1 }),
  completeTutorial: () => saveState({ hasPlayedBefore: true }),
  
  spawnExplosion: (position: Vector3Arr, color: string) => {
    set((state) => {
       const newParticles = Array.from({ length: 15 }, (_, i) => ({
          id: `p-${Date.now()}-${i}`,
          position: [...position] as Vector3Arr,
          color,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.5,
          velocity: [(Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10] as Vector3Arr
       }));
       return { particles: [...state.particles, ...newParticles] };
    });
  },

  setMoveVector: (x: number, y: number) => {
    set({ moveVector: { x, y } });
  },

  startLevel: (level: number) => set((state) => {
    let newBots: PlayerBotType[] = [];
    if (state.mode === 'pvp') {
       newBots = Array.from({ length: 3 }, (_, i) => ({
          id: `bot-${i}`,
          position: randomPositionRange(10, 20),
          health: 100,
          score: 0,
          isDead: false
       }));
    }
    return {
      status: 'playing',
      level,
      enemies: state.mode === 'open_galaxy' ? [] : generateEnemies(level, state.difficulty),
      capsules: state.mode === 'open_galaxy' ? [] : generateCapsules(level),
      enemyProjectiles: [],
      particles: [],
      bots: newBots,
      timeRemaining: state.mode === 'time_trial' ? 60 : 0,
      bullets: state.bullets < STARTING_BULLETS ? STARTING_BULLETS : state.bullets,
      health: STARTING_HEALTH, // restore health each level reset
      multiplier: 1,
      consecutiveHits: 0,
      levelStats: { shotsFired: 0, shotsHit: 0 },
    };
  }),

  shoot: () => {
    const { bullets, status, levelStats } = get();
    if (status !== 'playing' || bullets <= 0) return;
    set({ bullets: bullets - 1, levelStats: { ...levelStats, shotsFired: levelStats.shotsFired + 1 } });
  },

  hitEnemy: (id: string, isCritical?: boolean) => {
    set((state) => {
      let enemyTarget = state.enemies.find(e => e.id === id);
      if (!enemyTarget) return state;

      const damage = isCritical ? 30 : (enemyTarget.kind === 'boss' ? 5 : 10);
      const newHealth = enemyTarget.health - damage;
      
      const newLevelStats = { ...state.levelStats, shotsHit: state.levelStats.shotsHit + 1 };
      
      if (newHealth <= 0) {
        state.spawnExplosion(enemyTarget.position, enemyTarget.kind === 'boss' ? '#fbbf24' : '#ef4444');
        const remaining = state.enemies.filter(e => e.id !== id);
        const newConsecutiveHits = state.consecutiveHits + 1;
        const newMultiplier = Math.min(5, 1 + Math.floor(newConsecutiveHits / 5));
        
        let scoreAdd = 10;
        if (enemyTarget.kind === 'fast') scoreAdd = 15;
        if (enemyTarget.kind === 'shooter') scoreAdd = 20;
        if (enemyTarget.kind === 'armored') scoreAdd = 30;
        if (enemyTarget.kind === 'boss') scoreAdd = 100;
        
        const newScore = state.score + scoreAdd * state.multiplier;
        
        if (remaining.length === 0) {
          if (newScore > state.highScore) saveState({ highScore: newScore });
          return { enemies: remaining, score: newScore, consecutiveHits: newConsecutiveHits, multiplier: newMultiplier, status: 'levelcomplete', levelStats: newLevelStats };
        }
        return { enemies: remaining, score: newScore, consecutiveHits: newConsecutiveHits, multiplier: newMultiplier, levelStats: newLevelStats };
      } else {
        // Just damaged
        const newEnemies = state.enemies.map(e => e.id === id ? { ...e, health: newHealth } : e);
        return { enemies: newEnemies, levelStats: newLevelStats };
      }
    });
  },

  hitCapsule: (id: string) => {
    set((state) => {
      const remaining = state.capsules.filter(c => c.id !== id);
      return { capsules: remaining, bullets: state.bullets + 10, levelStats: { ...state.levelStats, shotsHit: state.levelStats.shotsHit + 1 } };
    });
  },

  registerMiss: () => set({ consecutiveHits: 0, multiplier: 1 }),

  takeDamage: () => {
    set((state) => {
      const damage = state.difficulty === 'easy' ? 5 : state.difficulty === 'hard' ? 20 : 10;
      const newHealth = state.health - damage;
      if (newHealth <= 0) {
        if (state.score > state.highScore) saveState({ highScore: state.score });
        return { health: 0, status: 'gameover' };
      }
      return { health: newHealth };
    });
  },

  updatePositions: (delta: number) => {
    set((state) => {
      if (state.status !== 'playing') return state;
      
      let gotHitThisFrame = false;
      const newProjectilesToAdd: EnemyProjectileType[] = [];

      let newTimeRemaining = state.timeRemaining;
      let nextStatus = state.status;
      if (state.mode === 'time_trial') {
         newTimeRemaining -= delta;
         if (newTimeRemaining <= 0) {
            if (state.score > state.highScore) saveState({ highScore: state.score });
            return { timeRemaining: 0, status: 'gameover' };
         }
      }

      // Player position update will be handled in GameScene.tsx based on camera rotation
      let currentPos = [...state.playerPosition] as Vector3Arr;

      const newEnemies = state.enemies.map(enemy => {
        // Time trial speed up
        const speedMultiplier = state.mode === 'time_trial' ? 1 + (60 - newTimeRemaining)*0.02 : 1;

        // In Open Galaxy, enemies might not aggressively chase or might do something else? 
        // For now, let's keep them chasing the player (origin or playerPosition). 
        // Since original logic chases 0,0,0, let's chase currentPos
        const x = enemy.position[0] - currentPos[0];
        const y = enemy.position[1] - currentPos[1];
        const z = enemy.position[2] - currentPos[2];
        const dist = Math.sqrt(x*x + y*y + z*z);
        
        if (dist < 1.5) {
          if (state.mode !== 'time_trial') gotHitThisFrame = true;
          // respawn the enemy slightly further away
          const newPos = randomPositionRange(12, 18);
          return { ...enemy, position: [currentPos[0]+newPos[0], currentPos[1]+newPos[1], currentPos[2]+newPos[2]] as Vector3Arr };
        }
        // Projectile logic
        let nextLastShot = enemy.lastShot;
        let burstCount = enemy.burstCount || 0;
        let weakPtTimer = enemy.weakPointTimer;
        let weakPtIndex = enemy.weakPointIndex;

        if (enemy.kind === 'boss') {
           weakPtTimer = (weakPtTimer || 0) - delta;
           if (weakPtTimer <= 0) {
              weakPtTimer = 4; // Change weak point every 4 seconds
              weakPtIndex = Math.floor(Math.random() * 4);
           }
        }

        if (enemy.kind === 'shooter') {
           nextLastShot = (enemy.lastShot || 0) + delta;
           const delay = state.difficulty === 'hard' ? 2.0 : 3.0;
           if (nextLastShot > Math.max(delay, delay + burstCount * 0.2)) {
              burstCount++;
              newProjectilesToAdd.push({
                 id: `ep-${Date.now()}-${Math.random()}`,
                 position: [...enemy.position] as Vector3Arr,
                 direction: [-x/dist, -y/dist, -z/dist],
                 speed: 14 * speedMultiplier,
                 kind: 'fast'
              });
              if (burstCount >= 3) {
                 nextLastShot = 0;
                 burstCount = 0;
              }
           }
        } else if (enemy.kind === 'boss') {
           nextLastShot = (enemy.lastShot || 0) + delta;
           const fireRate = state.difficulty === 'hard' ? 2.0 : 3.0; 
           if (nextLastShot > fireRate) {
              nextLastShot = 0;
              const baseDir = [-x/dist, -y/dist, -z/dist];
              // Fire 5 spread shots
              for(let i=0; i<5; i++) {
                const angle = (i - 2) * 0.2; 
                let dx = baseDir[0] + angle;
                let dy = baseDir[1];
                let dz = baseDir[2] + angle;
                const ddist = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;
                newProjectilesToAdd.push({
                   id: `ep-${Date.now()}-${Math.random()}-${i}`,
                   position: [...enemy.position] as Vector3Arr,
                   direction: [dx/ddist, dy/ddist, dz/ddist],
                   speed: 10 * speedMultiplier,
                   kind: i === 2 ? 'homing' : 'normal' // middle shot is homing
                });
              }
           }
        }

        const dirX = -x / dist;
        const dirY = -y / dist;
        const dirZ = -z / dist;
        
        // Stop moving if boss and close enough
        if (enemy.kind === 'boss' && dist < 15) {
           return { ...enemy, lastShot: nextLastShot, weakPointTimer: weakPtTimer, weakPointIndex: weakPtIndex };
        }

        const step = enemy.speed * speedMultiplier * delta;
        return {
          ...enemy,
          position: [enemy.position[0] + dirX * step, enemy.position[1] + dirY * step, enemy.position[2] + dirZ * step] as Vector3Arr,
          lastShot: nextLastShot,
          burstCount: burstCount,
          weakPointTimer: weakPtTimer,
          weakPointIndex: weakPtIndex
        };
      });

      let healthLoss = gotHitThisFrame ? 10 : 0; // contact damage

      const newEnemyProjectiles = state.enemyProjectiles
         .map(p => {
            let dir = p.direction;
            if (p.kind === 'homing') {
              const dx = currentPos[0] - p.position[0];
              const dy = currentPos[1] - p.position[1];
              const dz = currentPos[2] - p.position[2];
              const distToPlayer = Math.sqrt(dx*dx + dy*dy + dz*dz);
              if (distToPlayer > 0) {
                // Homing strength
                dir[0] = dir[0] * 0.96 + (dx/distToPlayer) * 0.04;
                dir[1] = dir[1] * 0.96 + (dy/distToPlayer) * 0.04;
                dir[2] = dir[2] * 0.96 + (dz/distToPlayer) * 0.04;
                const nDirDist = Math.sqrt(dir[0]*dir[0] + dir[1]*dir[1] + dir[2]*dir[2]);
                dir[0] /= nDirDist; dir[1] /= nDirDist; dir[2] /= nDirDist;
              }
            }
            const step = p.speed * delta;
            return {
               ...p,
               direction: dir,
               position: [p.position[0] + dir[0] * step, p.position[1] + dir[1] * step, p.position[2] + dir[2] * step] as Vector3Arr
            }
         })
         .filter(p => {
            const distX = p.position[0] - currentPos[0];
            const distY = p.position[1] - currentPos[1];
            const distZ = p.position[2] - currentPos[2];
            const distToPlayer = Math.sqrt(distX*distX + distY*distY + distZ*distZ);
            
            if (distToPlayer < 1.5) {
               healthLoss += 10; // projectile damage
               return false; 
            }
            
            const distFromOrigin = Math.sqrt(p.position[0]*p.position[0] + p.position[1]*p.position[1] + p.position[2]*p.position[2]);
            return distToPlayer > 0.5 && distFromOrigin < 200; // active until they pass play or go too far
         });

      const newParticles = state.particles.map(p => ({
         ...p,
         position: [p.position[0] + p.velocity[0] * delta, p.position[1] + p.velocity[1] * delta, p.position[2] + p.velocity[2] * delta] as Vector3Arr,
         life: p.life + delta
      })).filter(p => p.life < p.maxLife);

      if (healthLoss > 0) {
        state.addScreenShake(0.5); // Add camera shake on hit
        const damage = state.difficulty === 'easy' ? healthLoss * 0.5 : state.difficulty === 'hard' ? healthLoss * 2.0 : healthLoss;
        const newHealth = state.health - damage;
        if (newHealth <= 0) {
          if (state.score > state.highScore) saveState({ highScore: state.score });
          return { health: 0, status: 'gameover', enemies: newEnemies, enemyProjectiles: [...newEnemyProjectiles, ...newProjectilesToAdd], particles: newParticles, timeRemaining: newTimeRemaining, playerPosition: currentPos };
        }
        return { health: newHealth, enemies: newEnemies, enemyProjectiles: [...newEnemyProjectiles, ...newProjectilesToAdd], particles: newParticles, timeRemaining: newTimeRemaining, playerPosition: currentPos };
      }

      return { 
         enemies: newEnemies, 
         enemyProjectiles: [...newEnemyProjectiles, ...newProjectilesToAdd],
         particles: newParticles,
         timeRemaining: newTimeRemaining,
         playerPosition: currentPos,
         screenShakeIntensity: Math.max(0, state.screenShakeIntensity - delta * 2) 
      };
    });
  },

  resetGame: () => set({
    score: 0,
    bullets: STARTING_BULLETS,
    health: STARTING_HEALTH,
    level: 1,
    status: 'start',
    enemies: [],
    capsules: [],
    enemyProjectiles: [],
    particles: [],
    multiplier: 1,
    consecutiveHits: 0,
    screenShakeIntensity: 0
  })
};
});

onAuthStateChanged(auth, async (user) => {
  useGameStore.setState({ user, authLoaded: true });
  if (user) {
     const path = `users/${user.uid}`;
     try {
       const d = await getDoc(doc(db, "users", user.uid));
       if (d.exists()) {
          const data = d.data();
          useGameStore.setState({ highScore: data.highScore });
       }
     } catch(e) {
       handleFirestoreError(e, OperationType.GET, path);
     }
  }
});