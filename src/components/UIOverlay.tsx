import { useGameStore, Difficulty } from '../lib/store';
import { Target, Heart, Crosshair, Pause, Play, Volume2, VolumeX, Zap, ZapOff, Vibrate, AlertTriangle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { audio } from '../lib/audio';

import { Joystick } from 'react-joystick-component';
import { IJoystickUpdateEvent } from 'react-joystick-component/build/lib/Joystick';
import { motion } from 'motion/react';

import { socket } from '../lib/socket';

export function UIOverlay() {
  const { score, highScore, bullets, health, level, status, mode, timeRemaining, soundEnabled, hapticsEnabled, screenShakeEnabled, difficulty, multiplier, hasPlayedBefore, startLevel, resetGame, toggleSound, toggleHaptics, toggleScreenShake, setDifficulty, setMode, pauseGame, resumeGame, quitToMainMenu, completeTutorial, enemies, setMoveVector, levelStats, user, login, logout } = useGameStore();

  const [tutorialStep, setTutorialStep] = useState(0);

  const { setMultiplayerMatch, multiplayerMatch } = useGameStore();

  useEffect(() => {
     socket.on('match_state', (match) => {
        setMultiplayerMatch(match);
        if (match.status === 'playing' && status !== 'playing') {
           resetGame();
           startLevel(1);
           if (soundEnabled) audio.playBGM();
        }
     });
     return () => {
        socket.off('match_state');
     }
  }, [setMultiplayerMatch, status, resetGame, startLevel, soundEnabled]);

  const joinMatch = (matchMode: string) => {
     setMode(matchMode);
     handleDevicePermission();
     socket.emit('join_match', { userId: user?.uid || `anon-${Math.random()}`, mode: matchMode });
  };

  // Handle BGM lifecycle
  useEffect(() => {
    if (status === 'playing' && soundEnabled) {
       audio.playBGM();
    } else {
       audio.stopBGM();
    }
  }, [status, soundEnabled]);

  const handleDevicePermission = async () => {
    // Only needed for iOS 13+ devices
    if (typeof (window.DeviceOrientationEvent as any)?.requestPermission === 'function') {
      try {
        await (window.DeviceOrientationEvent as any).requestPermission();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const onStart = () => {
    handleDevicePermission();
    resetGame();
    if (soundEnabled) audio.playBGM();
    startLevel(1);
  };

  const onNextLevel = () => {
    startLevel(level + 1);
  };

  if (status === 'main_menu') {
    if (multiplayerMatch && multiplayerMatch.status === 'waiting') {
       return (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-20 text-white backdrop-blur-md px-4 text-center">
             <h2 className="text-4xl font-bold mb-4 text-blue-400 animate-pulse">Waiting for Players...</h2>
             <p className="text-xl text-gray-300">Mode: {multiplayerMatch.mode}</p>
             <p className="text-lg text-gray-400 mt-2">Players joined: {multiplayerMatch.players.length}</p>
             <button onClick={() => { setMultiplayerMatch(null); }} className="mt-12 px-6 py-2 bg-red-600 rounded-full font-bold uppercase transition hover:bg-red-500">Cancel</button>
          </div>
       );
    }
    
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 text-white backdrop-blur-md px-4">
        <h1 className="text-6xl md:text-8xl font-black mb-4 font-mono text-center tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
          SHOOT<span className="text-red-500">AR</span>
        </h1>
        {highScore > 0 && <p className="mb-4 text-2xl text-yellow-400 font-bold tracking-widest">HIGH SCORE: {highScore}</p>}
        
        <div className="mb-8 absolute top-4 right-4 text-center border border-white/20 p-2 rounded-xl bg-white/5 backdrop-blur">
           {user ? (
              <div className="flex flex-col items-center gap-2">
                 <p className="text-sm font-semibold truncate max-w-[150px]">Hi, {user.displayName || 'Player'}</p>
                 <button onClick={logout} className="text-xs bg-red-600/50 hover:bg-red-600 px-3 py-1 rounded-full text-white font-medium uppercase transition">Logout</button>
              </div>
           ) : (
              <button onClick={login} className="text-sm bg-blue-600/80 hover:bg-blue-600 px-4 py-2 rounded-xl text-white font-bold uppercase tracking-wider shadow-lg transition">Login with Google</button>
           )}
        </div>

        <div className="flex flex-col gap-4 w-full max-w-sm overflow-y-auto max-h-[60vh] py-4">
          <button onClick={() => { setMode('survival'); resetGame(); handleDevicePermission(); startLevel(1); if(soundEnabled) audio.playBGM(); }} className="w-full py-4 bg-red-600 hover:bg-red-500 active:bg-red-700 rounded-xl font-bold text-xl tracking-wide uppercase transition-transform hover:scale-105">
            Survival Mode
          </button>
          <button onClick={() => { setMode('time_trial'); resetGame(); handleDevicePermission(); startLevel(1); if(soundEnabled) audio.playBGM(); }} className="w-full py-4 bg-orange-600 hover:bg-orange-500 active:bg-orange-700 rounded-xl font-bold text-xl tracking-wide uppercase transition-transform hover:scale-105">
            Time Trial
          </button>
          <button onClick={() => { setMode('pvp'); resetGame(); handleDevicePermission(); startLevel(1); if(soundEnabled) audio.playBGM(); }} className="w-full py-4 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 rounded-xl font-bold text-xl tracking-wide uppercase transition-transform hover:scale-105">
            PvP Bot Match
          </button>
          <div className="border border-white/20 p-4 rounded-xl mt-4 flex flex-col gap-2">
             <h3 className="text-center font-bold text-lg text-blue-300">Multiplayer</h3>
             <button onClick={() => joinMatch('1v1')} className="w-full py-3 bg-blue-800 hover:bg-blue-700 active:bg-blue-900 rounded-xl font-bold text-md tracking-wide uppercase transition-transform">
               Play 1v1
             </button>
             <button onClick={() => joinMatch('2v2')} className="w-full py-3 bg-blue-800 hover:bg-blue-700 active:bg-blue-900 rounded-xl font-bold text-md tracking-wide uppercase transition-transform">
               Play 2v2
             </button>
             <button onClick={() => joinMatch('3v3')} className="w-full py-3 bg-blue-800 hover:bg-blue-700 active:bg-blue-900 rounded-xl font-bold text-md tracking-wide uppercase transition-transform">
               Play 3v3
             </button>
             <button onClick={() => joinMatch('4v4')} className="w-full py-3 bg-blue-800 hover:bg-blue-700 active:bg-blue-900 rounded-xl font-bold text-md tracking-wide uppercase transition-transform">
               Play 4v4
             </button>
          </div>
          <button onClick={() => { setMode('open_galaxy'); resetGame(); handleDevicePermission(); startLevel(1); if(soundEnabled) audio.playBGM(); }} className="w-full mt-4 py-4 bg-gray-600 hover:bg-gray-500 active:bg-gray-700 rounded-xl font-bold text-xl tracking-wide uppercase transition-transform hover:scale-105">
            Open Galaxy
          </button>
        </div>
      </div>
    );
  }

  if (status === 'start') {
    if (!hasPlayedBefore) {
       const tutorialContent = [
         { title: "Welcome to ShootAR", text: "Look around you by moving your device or dragging the mouse.", btn: "Next" },
         { title: "Defend Yourself", text: "Red shapes are enemies. Tap anywhere on your screen to shoot them.", btn: "Next" },
         { title: "Manage Ammo & Score", text: "Shoot glowing blue capsules to reload. Consecutive hits increase your score multiplier!", btn: "Play" }
       ];
       return (
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 text-white backdrop-blur-sm px-4 text-center">
            <h2 className="text-4xl font-bold mb-4 text-red-500 drop-shadow-md">{tutorialContent[tutorialStep].title}</h2>
            <p className="text-xl mb-8 max-w-md text-gray-300">{tutorialContent[tutorialStep].text}</p>
            <button onClick={() => {
              if (tutorialStep < tutorialContent.length - 1) {
                setTutorialStep(tutorialStep + 1);
              } else {
                completeTutorial();
                onStart();
              }
            }} className="px-8 py-4 bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-full font-bold text-xl uppercase tracking-wider transition-colors">
              {tutorialContent[tutorialStep].btn}
            </button>
         </div>
       );
    }

    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20 text-white backdrop-blur-sm px-4">
        <div className="absolute top-4 right-4 z-30 flex flex-col md:flex-row gap-2">
          <button onClick={toggleSound} className="p-3 md:p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors" title="Toggle Sound">
            {soundEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
          </button>
          <button onClick={toggleHaptics} className="p-3 md:p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors" title="Toggle Haptics">
            {hapticsEnabled ? <Zap size={24} /> : <ZapOff size={24} />}
          </button>
          <button onClick={toggleScreenShake} className="p-3 md:p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors" title="Toggle Screen Shake">
            {screenShakeEnabled ? <Vibrate size={24} /> : <Vibrate size={24} className="text-gray-500 line-through" />}
          </button>
        </div>
        
        <h1 className="text-5xl md:text-6xl font-bold mb-2 font-mono text-center tracking-tight text-white drop-shadow-md">ShootAR <span className="text-red-500 text-4xl">Web</span></h1>
        
        {highScore > 0 && <p className="mb-6 text-xl text-yellow-400 font-bold border border-yellow-400 border-dashed px-4 py-2 rounded">HIGH SCORE: {highScore}</p>}

        <p className="text-center md:text-lg max-w-md mb-8 text-gray-200 px-4">
          Enemies appear in the area around you. Move your phone (or drag with mouse) to aim, and tap the screen to shoot. Destroy blue capsules to get more bullets.
        </p>

        <div className="flex gap-4 mb-8">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-4 py-2 rounded font-bold uppercase transition-colors ${difficulty === d ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
            >
              {d}
            </button>
          ))}
        </div>

        <button 
          onClick={onStart}
          className="px-8 py-4 bg-red-600 hover:bg-red-700 active:bg-red-800 transition-colors rounded-full font-bold text-xl uppercase tracking-wider"
        >
          Start Game
        </button>
      </div>
    );
  }

  if (status === 'paused') {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 text-white backdrop-blur-sm px-4">
        <h1 className="text-5xl font-bold mb-8 text-white">PAUSED</h1>
        
        <div className="flex gap-4 w-full flex-wrap justify-center mb-8">
           <div className="w-full flex gap-2 justify-center">
             <button onClick={toggleSound} className="flex-1 max-w-[120px] flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-full hover:bg-gray-700 font-bold text-sm">
                {soundEnabled ? <><Volume2 size={20}/> Sound</> : <><VolumeX size={20}/></>}
             </button>
             <button onClick={toggleHaptics} className="flex-1 max-w-[120px] flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-full hover:bg-gray-700 font-bold text-sm">
                {hapticsEnabled ? <><Zap size={20}/> Haptics</> : <><ZapOff size={20}/></>}
             </button>
             <button onClick={toggleScreenShake} className="flex-1 max-w-[120px] flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 rounded-full hover:bg-gray-700 font-bold text-sm">
                {screenShakeEnabled ? <Vibrate size={20}/> : <span className="line-through text-gray-500"><Vibrate size={20}/></span>} Shake
             </button>
           </div>
           
           <div className="flex gap-2 w-full justify-center">
             {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`px-3 py-2 text-sm rounded font-bold uppercase transition-colors ${difficulty === d ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
              >
                {d}
              </button>
            ))}
           </div>
        </div>

        <div className="flex flex-col gap-4 items-center w-full max-w-sm">
          <button 
            onClick={resumeGame}
            className="w-full px-8 py-4 bg-white text-black hover:bg-gray-200 active:bg-gray-300 transition-colors rounded-full font-bold text-xl uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <Play fill="currentColor" /> Resume
          </button>
          <button 
            onClick={quitToMainMenu}
            className="w-full px-8 py-4 bg-red-600/50 text-white hover:bg-red-600 transition-colors rounded-full font-bold text-xl uppercase tracking-wider"
          >
            Quit to Menu
          </button>
        </div>
      </div>
    );
  }

  if (status === 'gameover') {
    const shareScore = () => {
       alert(`I scored ${score} on level ${level} in ShootAR! Can you beat me?`);
    };

    return (
      <motion.div 
         initial={{ opacity: 0, scale: 0.95 }} 
         animate={{ opacity: 1, scale: 1 }} 
         className="absolute inset-0 flex flex-col items-center justify-center bg-red-950/90 z-20 text-white backdrop-blur-md px-4"
      >
        <motion.h1 
           initial={{ y: -50, opacity: 0 }} 
           animate={{ y: 0, opacity: 1 }}
           className="text-6xl md:text-8xl font-black mb-2 text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.6)]"
        >
           GAME OVER
        </motion.h1>
        
        <motion.div 
           initial={{ opacity: 0 }} 
           animate={{ opacity: 1 }} 
           transition={{ delay: 0.2 }}
           className="bg-black/50 p-6 md:p-8 rounded-2xl border border-red-500/30 text-center mb-8 shadow-2xl w-full max-w-md"
        >
          <div className="text-xl md:text-2xl space-y-4 font-mono">
            <p className="text-red-200">Level Reached: <span className="font-bold text-red-500">{level}</span></p>
            <p className="text-red-200">Final Score: <span className="font-bold text-yellow-400 text-3xl">{score}</span></p>
            <p className="text-red-200">High Score: <span className="font-bold text-yellow-500">{highScore}</span></p>
            {mode === 'time_trial' && <p className="text-red-400 font-bold tracking-widest mt-4">TIME EXPIRED!</p>}
          </div>
        </motion.div>

        <motion.div 
           initial={{ y: 50, opacity: 0 }} 
           animate={{ y: 0, opacity: 1 }} 
           transition={{ delay: 0.4 }}
           className="flex flex-col gap-3 w-full max-w-sm"
        >
          <button 
            onClick={() => startLevel(level)}
            className="w-full px-8 py-4 bg-red-600 hover:bg-red-500 active:bg-red-700 transition-colors rounded-xl font-bold text-xl uppercase tracking-wider shadow-[0_0_15px_rgba(239,68,68,0.5)]"
          >
            Retry Level {level}
          </button>
          <button 
            onClick={onStart}
            className="w-full px-8 py-3 bg-red-900 border border-red-500 text-red-200 hover:bg-red-800 transition-colors rounded-xl font-bold text-lg uppercase tracking-wider"
          >
            Play from Start
          </button>
          <button 
            onClick={shareScore}
            className="w-full px-8 py-3 bg-blue-600/80 text-white hover:bg-blue-500 transition-colors rounded-xl font-bold text-lg uppercase tracking-wider"
          >
            Share Score
          </button>
          <button 
            onClick={quitToMainMenu}
            className="w-full px-8 py-3 bg-transparent text-gray-400 hover:text-white transition-colors rounded-xl font-bold text-lg uppercase tracking-wider mt-2"
          >
            Main Menu
          </button>
        </motion.div>
      </motion.div>
    );
  }

  if (status === 'levelcomplete') {
    const accuracy = levelStats.shotsFired > 0 ? Math.round((levelStats.shotsHit / levelStats.shotsFired) * 100) : 0;
    return (
      <motion.div 
         initial={{ opacity: 0 }} 
         animate={{ opacity: 1 }} 
         className="absolute inset-0 flex flex-col items-center justify-center bg-blue-950/90 z-20 text-white backdrop-blur-md px-4"
      >
        <motion.h1 
           initial={{ y: 20, opacity: 0 }} 
           animate={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.1 }}
           className="text-5xl md:text-7xl font-black mb-6 text-blue-300 tracking-tighter drop-shadow-lg"
        >
           Level {level} Complete!
        </motion.h1>
        
        <motion.div 
           initial={{ scale: 0.9, opacity: 0 }} 
           animate={{ scale: 1, opacity: 1 }}
           transition={{ delay: 0.3 }}
           className="flex flex-col items-center bg-black/40 p-6 md:p-8 rounded-2xl mb-8 border border-blue-500/30 shadow-[0_0_30px_rgba(59,130,246,0.3)] w-full max-w-md"
        >
           <p className="text-4xl font-bold mb-6 font-mono text-yellow-400 drop-shadow text-center">SCORE: {score}</p>
           <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-lg md:text-xl font-mono text-blue-100 w-full">
              <span className="text-right text-blue-300/80">Shots Fired:</span><span className="font-bold">{levelStats.shotsFired}</span>
              <span className="text-right text-blue-300/80">Shots Hit:</span><span className="font-bold">{levelStats.shotsHit}</span>
              <span className="text-right text-blue-300/80">Accuracy:</span><span className="font-bold text-green-400">{accuracy}%</span>
           </div>
        </motion.div>

        <motion.div 
           initial={{ y: 20, opacity: 0 }} 
           animate={{ y: 0, opacity: 1 }}
           transition={{ delay: 0.5 }}
           className="flex flex-col gap-4 w-full max-w-sm"
        >
          <button 
            onClick={onNextLevel}
            className="w-full px-8 py-4 bg-white text-blue-900 hover:bg-blue-50 active:bg-blue-100 transition-colors rounded-full font-bold text-xl uppercase tracking-wider"
          >
            Next Level
          </button>
          <button 
            onClick={quitToMainMenu}
            className="w-full px-8 py-4 bg-transparent text-blue-200 hover:bg-blue-900 border border-blue-800 transition-colors rounded-full font-bold text-xl uppercase tracking-wider"
          >
            Main Menu
          </button>
        </motion.div>
      </motion.div>
    );
  }

  let activeHint = null;
  if (bullets === 0) activeHint = "OUT OF AMMO! Shoot blue capsules!";
  else if (bullets <= 5) activeHint = "Low ammo! Find blue capsules.";
  else if (health <= 30) activeHint = "Critical health! Keep moving & dodge!";
  else if (enemies.some(e => e.kind === 'boss')) activeHint = "BOSS EVENT! Keep firing and dodging!";
  
  return (
    <>
      <div className="absolute top-0 left-0 right-0 p-4 md:p-6 flex justify-between items-start z-10 pointer-events-none drop-shadow-lg text-white">
        <div className="flex flex-col gap-2 font-mono text-lg md:text-xl font-bold">
          <div className="flex items-center gap-2">
             <span className="text-yellow-400 w-16 md:w-24 text-sm md:text-xl">SCORE:</span>
             <span className="text-white bg-black/40 px-2 py-1 md:px-3 rounded w-20 md:w-28 text-right flex justify-between items-center text-sm md:text-xl">
               <span>{score}</span>
               {multiplier > 1 && <span className="text-[10px] md:text-xs text-orange-400 font-bold ml-1">x{multiplier}</span>}
             </span>
          </div>
          <div className="flex items-center gap-2">
             <span className="text-green-400 w-16 md:w-24 text-sm md:text-xl">LEVEL:</span>
             <span className="text-white bg-black/40 px-2 py-1 md:px-3 rounded w-20 md:w-28 text-right text-sm md:text-xl">{level}</span>
          </div>
          {mode === 'time_trial' && (
             <div className="flex items-center gap-2 mt-2">
                <span className="text-orange-400 w-16 md:w-24 text-sm md:text-xl">TIME:</span>
                <span className="text-white bg-black/40 px-2 py-1 md:px-3 rounded w-20 md:w-28 text-right text-sm md:text-xl">{Math.ceil(timeRemaining)}s</span>
             </div>
          )}
        </div>
        
        <div className="flex flex-col gap-2 font-mono text-lg md:text-xl font-bold items-end">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button onClick={pauseGame} className="mr-2 p-2 bg-black/50 hover:bg-black/80 rounded-full transition-colors text-white active:scale-95">
               <Pause size={20} fill="currentColor" />
            </button>
            <Heart className={`text-red-500 fill-red-500 w-5 h-5 md:w-6 md:h-6 ${health <= 30 ? 'animate-pulse' : ''}`} />
            <span className={`text-white bg-black/40 px-2 py-1 md:px-3 rounded w-16 md:w-20 text-right text-sm md:text-xl ${health <= 30 ? 'text-red-400' : ''}`}>{Math.max(0, Math.floor(health))}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-white bg-black/40 px-2 py-1 md:px-3 rounded w-16 md:w-20 text-right text-sm md:text-xl ${bullets <= 5 ? 'text-red-400 animate-pulse' : ''}`}>{bullets}</span>
            <Target className="text-blue-400 w-5 h-5 md:w-6 md:h-6" />
          </div>
        </div>
      </div>

      {/* Target Marker HUD */}
      {status === 'playing' && enemies.map(e => (
         <div key={e.id} className="absolute left-1/2 top-1/2 -ml-2 -mt-2 w-4 h-4 bg-transparent border-red-500/10 pointer-events-none rounded-full" /> 
      ))}

      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none text-white/50">
        <Crosshair size={40} md:size={48} strokeWidth={1} />
      </div>

      {/* Dynamic Contextual Hint */}
      {activeHint && (
         <div className={`absolute bottom-20 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-auto text-center font-bold text-lg md:text-xl drop-shadow-md bg-black/50 p-3 md:pb-4 rounded-xl flex justify-center items-center gap-2 pointer-events-none z-10 transition-opacity duration-300 ${bullets === 0 ? 'text-red-500 animate-bounce border border-red-500/50' : 'text-yellow-400 animate-pulse'}`}>
           <AlertTriangle size={24} /> {activeHint}
         </div>
      )}

      {/* Virtual Joystick for movement */}
      {mode === 'open_galaxy' && status === 'playing' && (
         <div className="absolute bottom-8 left-8 z-20 opacity-50 hover:opacity-100 transition-opacity">
            <Joystick 
               size={100} 
               baseColor="#333" 
               stickColor="#888" 
               move={(e: IJoystickUpdateEvent) => {
                  if (e.x !== null && e.y !== null) {
                     setMoveVector(e.x / 50, -e.y / 50); // normalize roughly to -1 to 1 based on default size
                  }
               }} 
               stop={() => setMoveVector(0, 0)}
            />
         </div>
      )}
    </>
  );
}
