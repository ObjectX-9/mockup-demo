import { useMemo, useRef, useEffect } from 'react'
import { useLoader, useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

type MockupPlaneProps = {
  imageUrl: string | null
  planeAspect: number
  roughness: number
  metalness: number
  scale: number
}

// Placeholder texture data URL (gray gradient)
const placeholderDataUrl = (() => {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 600
  const ctx = canvas.getContext('2d')!
  
  // Create gradient background
  const gradient = ctx.createLinearGradient(0, 0, 800, 600)
  gradient.addColorStop(0, '#2a2a2a')
  gradient.addColorStop(1, '#1a1a1a')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 800, 600)
  
  // Draw placeholder text
  ctx.fillStyle = '#444'
  ctx.font = 'bold 48px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('上传图片', 400, 280)
  
  ctx.fillStyle = '#333'
  ctx.font = '24px Arial'
  ctx.fillText('支持 PNG / JPG', 400, 340)
  
  return canvas.toDataURL()
})()

function MockupContent({
  imageUrl,
  planeAspect,
  roughness,
  metalness,
  scale,
}: MockupPlaneProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  
  // Calculate dimensions
  const baseWidth = 2.5
  const width = baseWidth * scale
  const height = (baseWidth / planeAspect) * scale
  const depth = 0.05
  
  // Load texture
  const texture = useLoader(
    THREE.TextureLoader,
    imageUrl || placeholderDataUrl
  )

  // Configure texture
  useEffect(() => {
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.wrapS = THREE.ClampToEdgeWrapping
    texture.wrapT = THREE.ClampToEdgeWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
  }, [texture])

  // Subtle floating animation
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.05
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.02
    }
  })

  return (
    <group>
      {/* Main mockup with rounded corners */}
      <RoundedBox
        ref={meshRef}
        args={[width, height, depth]}
        radius={0.02}
        smoothness={4}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={texture}
          roughness={roughness}
          metalness={metalness}
          side={THREE.FrontSide}
        />
      </RoundedBox>

      {/* Back face */}
      <mesh position={[0, 0, -depth / 2 - 0.001]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color="#1a1a1a"
          roughness={0.9}
          metalness={0.1}
        />
      </mesh>

      {/* Frame/border effect */}
      <mesh position={[0, 0, depth / 2 + 0.001]}>
        <ringGeometry args={[
          Math.max(width, height) * 0.5 + 0.02,
          Math.max(width, height) * 0.5 + 0.04,
          64
        ]} />
        <meshBasicMaterial color="#333" transparent opacity={0} />
      </mesh>
    </group>
  )
}

export default function MockupPlane(props: MockupPlaneProps) {
  // Key forces re-mount when imageUrl changes to load new texture
  return <MockupContent key={props.imageUrl || 'placeholder'} {...props} />
}
