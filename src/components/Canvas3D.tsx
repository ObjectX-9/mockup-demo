import { Suspense, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, ContactShadows, PerspectiveCamera } from '@react-three/drei'
import MockupPlane from './MockupPlane'

type Canvas3DProps = {
  imageUrl: string | null
  planeAspect: number
  roughness: number
  metalness: number
  envIntensity: number
  scale: number
  isDarkMode: boolean
}

export default function Canvas3D({
  imageUrl,
  planeAspect,
  roughness,
  metalness,
  envIntensity,
  scale,
  isDarkMode,
}: Canvas3DProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null)

  const handleDoubleClick = () => {
    if (controlsRef.current) {
      controlsRef.current.reset()
    }
  }

  return (
    <Canvas
      gl={{ 
        preserveDrawingBuffer: true,
        antialias: true,
        alpha: true,
      }}
      dpr={[1, 2]}
      onDoubleClick={handleDoubleClick}
      style={{ background: isDarkMode ? '#0a0a0a' : '#f0f0f0' }}
    >
      <PerspectiveCamera makeDefault position={[0, 0, 4]} fov={45} />
      
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={0.8} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} />

      {/* Environment */}
      <Suspense fallback={null}>
        <Environment
          preset="studio"
          environmentIntensity={envIntensity}
        />
      </Suspense>

      {/* Mockup Plane */}
      <Suspense fallback={null}>
        <MockupPlane
          imageUrl={imageUrl}
          planeAspect={planeAspect}
          roughness={roughness}
          metalness={metalness}
          scale={scale}
        />
      </Suspense>

      {/* Ground Shadow */}
      <ContactShadows
        position={[0, -1.5, 0]}
        opacity={isDarkMode ? 0.4 : 0.3}
        scale={10}
        blur={2}
        far={4}
      />

      {/* Controls */}
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.05}
        minDistance={2}
        maxDistance={10}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI - Math.PI / 6}
      />
    </Canvas>
  )
}
