import { Canvas } from '@react-three/fiber';
import { CameraBackground } from './components/CameraBackground';
import { GameScene } from './components/GameScene';
import { UIOverlay } from './components/UIOverlay';

export default function App() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none">
      <CameraBackground />
      
      <div className="absolute inset-0 z-10">
        <Canvas camera={{ position: [0, 0, 0], fov: 75 }}>
          <GameScene />
        </Canvas>
      </div>

      <UIOverlay />
    </div>
  );
}
