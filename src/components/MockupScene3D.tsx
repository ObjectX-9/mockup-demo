import { useState, useRef, useEffect, Suspense } from 'react'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { 
  Upload, 
  Crosshair, 
  RotateCcw, 
  Check,
  Wand2,
  MousePointer,
  Download
} from 'lucide-react'

type Point = { x: number; y: number }

type Props = {
  onExport: (canvas: HTMLCanvasElement) => void
}

// 预设场景模板（模拟 AI 检测结果）
const presetScenes = [
  {
    id: 'phone-desk',
    name: '手机场景',
    image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=1200&h=800&fit=crop',
    corners: [
      { x: 42, y: 18 },
      { x: 58, y: 18 },
      { x: 58, y: 78 },
      { x: 42, y: 78 },
    ]
  },
  {
    id: 'laptop-desk',
    name: '笔记本场景',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1200&h=800&fit=crop',
    corners: [
      { x: 15, y: 12 },
      { x: 85, y: 12 },
      { x: 85, y: 62 },
      { x: 15, y: 62 },
    ]
  },
  {
    id: 'billboard',
    name: '广告牌场景',
    image: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&h=800&fit=crop',
    corners: [
      { x: 25, y: 20 },
      { x: 75, y: 20 },
      { x: 75, y: 70 },
      { x: 25, y: 70 },
    ]
  },
]

// 3D 场景中的透视平面
function PerspectivePlane({ 
  corners, 
  textureUrl, 
  sceneImage
}: { 
  corners: Point[]
  textureUrl: string | null
  sceneImage: string
}) {
  useThree()
  
  // 加载场景背景
  const backgroundTexture = useLoader(THREE.TextureLoader, sceneImage)
  
  // 加载用户图片纹理
  const userTexture = useLoader(
    THREE.TextureLoader,
    textureUrl || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  )

  useEffect(() => {
    userTexture.colorSpace = THREE.SRGBColorSpace
    backgroundTexture.colorSpace = THREE.SRGBColorSpace
  }, [userTexture, backgroundTexture])

  // 将 2D 百分比坐标转换为 3D 坐标
  const convertTo3D = (point: Point): THREE.Vector3 => {
    const x = (point.x / 100 - 0.5) * 4
    const y = -(point.y / 100 - 0.5) * 3
    return new THREE.Vector3(x, y, 0.01)
  }

  // 创建自定义几何体
  const geometry = new THREE.BufferGeometry()
  
  if (corners.length === 4) {
    const positions = corners.map(c => convertTo3D(c))
    
    // 顶点位置
    const vertices = new Float32Array([
      positions[0].x, positions[0].y, positions[0].z,
      positions[1].x, positions[1].y, positions[1].z,
      positions[2].x, positions[2].y, positions[2].z,
      positions[0].x, positions[0].y, positions[0].z,
      positions[2].x, positions[2].y, positions[2].z,
      positions[3].x, positions[3].y, positions[3].z,
    ])
    
    // UV 坐标
    const uvs = new Float32Array([
      0, 1,
      1, 1,
      1, 0,
      0, 1,
      1, 0,
      0, 0,
    ])
    
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3))
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  }

  return (
    <group>
      {/* 背景场景图 */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[4, 3]} />
        <meshBasicMaterial map={backgroundTexture} />
      </mesh>
      
      {/* 透视变换的用户图片 */}
      {textureUrl && corners.length === 4 && (
        <mesh geometry={geometry}>
          <meshBasicMaterial 
            map={userTexture} 
            transparent 
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  )
}

export default function MockupScene3D({ onExport }: Props) {
  const [sceneImage, setSceneImage] = useState<string>(presetScenes[0].image)
  const [userImage, setUserImage] = useState<string | null>(null)
  const [corners, setCorners] = useState<Point[]>(presetScenes[0].corners)
  const [isMarking, setIsMarking] = useState(false)
  const [markingIndex, setMarkingIndex] = useState(0)
  const [tempCorners, setTempCorners] = useState<Point[]>([])
  const [selectedPreset, setSelectedPreset] = useState(presetScenes[0].id)
  
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const sceneInputRef = useRef<HTMLInputElement>(null)

  // 上传场景图片
  const handleSceneUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setSceneImage(url)
    setCorners([])
    setSelectedPreset('')
  }

  // 上传用户图片
  const handleUserImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUserImage(URL.createObjectURL(file))
  }

  // 选择预设场景
  const handlePresetSelect = (preset: typeof presetScenes[0]) => {
    setSceneImage(preset.image)
    setCorners(preset.corners)
    setSelectedPreset(preset.id)
    setIsMarking(false)
    setTempCorners([])
  }

  // 开始标注模式
  const startMarking = () => {
    setIsMarking(true)
    setMarkingIndex(0)
    setTempCorners([])
  }

  // 在图片上点击标注角点
  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isMarking || !containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    const newCorners = [...tempCorners, { x, y }]
    setTempCorners(newCorners)

    if (newCorners.length === 4) {
      setCorners(newCorners)
      setIsMarking(false)
      setTempCorners([])
    } else {
      setMarkingIndex(markingIndex + 1)
    }
  }

  // 模拟 AI 检测
  const simulateAIDetection = () => {
    // 模拟 AI 正在处理
    setCorners([])
    
    setTimeout(() => {
      // 模拟检测结果 - 返回一个居中的矩形区域
      const detectedCorners = [
        { x: 30, y: 25 },
        { x: 70, y: 25 },
        { x: 70, y: 75 },
        { x: 30, y: 75 },
      ]
      setCorners(detectedCorners)
    }, 1500)
  }

  // 重置角点
  const resetCorners = () => {
    setCorners([])
    setTempCorners([])
    setIsMarking(false)
  }

  // 导出
  const handleExport = () => {
    const canvas = canvasContainerRef.current?.querySelector('canvas')
    if (canvas) {
      onExport(canvas)
    }
  }

  const cornerLabels = ['左上', '右上', '右下', '左下']

  return (
    <div className="flex h-full">
      {/* 左侧控制面板 */}
      <div className="w-72 bg-[#111] border-r border-[#222] p-4 flex flex-col gap-4 overflow-y-auto">
        {/* 场景选择 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">场景模板</h3>
          <div className="grid grid-cols-2 gap-2">
            {presetScenes.map(preset => (
              <button
                key={preset.id}
                onClick={() => handlePresetSelect(preset)}
                className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                  selectedPreset === preset.id
                    ? 'border-violet-500'
                    : 'border-transparent hover:border-[#444]'
                }`}
              >
                <img
                  src={preset.image}
                  alt={preset.name}
                  className="w-full h-14 object-cover"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <span className="text-white text-xs font-medium">{preset.name}</span>
                </div>
              </button>
            ))}
          </div>
          
          {/* 自定义场景 */}
          <button
            onClick={() => sceneInputRef.current?.click()}
            className="w-full py-2 border border-dashed border-[#444] rounded-lg text-gray-400 text-sm hover:border-violet-500 hover:text-violet-400 transition-colors"
          >
            + 上传自定义场景
          </button>
          <input
            ref={sceneInputRef}
            type="file"
            accept="image/*"
            onChange={handleSceneUpload}
            className="hidden"
          />
        </div>

        {/* 放置区域标注 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">放置区域</h3>
          
          <div className="flex gap-2">
            <button
              onClick={simulateAIDetection}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-violet-600 hover:bg-violet-700 rounded-lg text-white text-sm font-medium transition-colors"
            >
              <Wand2 className="w-4 h-4" />
              AI 识别
            </button>
            <button
              onClick={startMarking}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                isMarking 
                  ? 'bg-orange-600 text-white' 
                  : 'bg-[#222] hover:bg-[#333] text-white'
              }`}
            >
              <MousePointer className="w-4 h-4" />
              手动标注
            </button>
          </div>

          {isMarking && (
            <div className="p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg">
              <p className="text-orange-400 text-sm">
                点击图片标注第 {markingIndex + 1} 个角点（{cornerLabels[markingIndex]}）
              </p>
              <p className="text-orange-400/60 text-xs mt-1">
                已标注: {tempCorners.length}/4
              </p>
            </div>
          )}

          {corners.length === 4 && !isMarking && (
            <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2">
              <Check className="w-4 h-4 text-green-400" />
              <p className="text-green-400 text-sm">已识别放置区域</p>
            </div>
          )}

          <button
            onClick={resetCorners}
            className="w-full flex items-center justify-center gap-1.5 py-2 bg-[#222] hover:bg-[#333] rounded-lg text-white text-sm transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            重置区域
          </button>
        </div>

        {/* 用户图片上传 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">放置图片</h3>
          
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-[#333] rounded-xl p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            {userImage ? (
              <img
                src={userImage}
                alt="用户图片"
                className="w-full h-24 object-contain rounded-lg"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-gray-500">
                <Upload className="w-6 h-6" />
                <span className="text-xs">点击上传图片</span>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUserImageUpload}
            className="hidden"
          />
        </div>

        {/* 导出按钮 */}
        <button
          onClick={handleExport}
          disabled={!userImage || corners.length !== 4}
          className="mt-auto flex items-center justify-center gap-2 py-3 bg-violet-600 hover:bg-violet-700 disabled:bg-[#333] disabled:text-gray-500 text-white rounded-lg font-medium transition-colors"
        >
          <Download className="w-4 h-4" />
          导出图片
        </button>
      </div>

      {/* 右侧预览区 */}
      <div className="flex-1 flex flex-col">
        {/* 2D 标注视图 */}
        <div className="flex-1 p-4 bg-[#0a0a0a] flex items-center justify-center">
          <div
            ref={containerRef}
            className="relative max-w-3xl w-full aspect-[3/2] rounded-xl overflow-hidden shadow-2xl cursor-crosshair"
            onClick={handleImageClick}
          >
            <img
              src={sceneImage}
              alt="场景"
              className="w-full h-full object-cover"
            />

            {/* 显示已标注的角点和区域 */}
            {(corners.length > 0 || tempCorners.length > 0) && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {/* 连接线 */}
                {corners.length === 4 && (
                  <polygon
                    points={corners.map(c => `${c.x}%,${c.y}%`).join(' ')}
                    fill="rgba(139, 92, 246, 0.2)"
                    stroke="rgba(139, 92, 246, 0.8)"
                    strokeWidth="2"
                  />
                )}
                
                {/* 临时连接线 */}
                {tempCorners.length > 1 && (
                  <polyline
                    points={tempCorners.map(c => `${c.x}%,${c.y}%`).join(' ')}
                    fill="none"
                    stroke="rgba(249, 115, 22, 0.8)"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  />
                )}
              </svg>
            )}

            {/* 角点标记 */}
            {[...corners, ...tempCorners].map((corner, i) => (
              <div
                key={i}
                className={`absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                  i < corners.length 
                    ? 'bg-violet-500 border-white' 
                    : 'bg-orange-500 border-white'
                }`}
                style={{ left: `${corner.x}%`, top: `${corner.y}%` }}
              >
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs text-white bg-black/50 px-1 rounded">
                  {cornerLabels[i % 4]}
                </span>
              </div>
            ))}

            {/* 用户图片预览（2D 透视变换） */}
            {userImage && corners.length === 4 && (
              <div 
                className="absolute pointer-events-none"
                style={{
                  left: `${Math.min(...corners.map(c => c.x))}%`,
                  top: `${Math.min(...corners.map(c => c.y))}%`,
                  width: `${Math.max(...corners.map(c => c.x)) - Math.min(...corners.map(c => c.x))}%`,
                  height: `${Math.max(...corners.map(c => c.y)) - Math.min(...corners.map(c => c.y))}%`,
                }}
              >
                <img
                  src={userImage}
                  alt="放置的图片"
                  className="w-full h-full object-cover opacity-90"
                />
              </div>
            )}

            {/* 空状态提示 */}
            {corners.length === 0 && !isMarking && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <div className="text-center text-white">
                  <Crosshair className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="font-medium">点击"AI 识别"或"手动标注"</p>
                  <p className="text-sm opacity-70">来标记图片放置区域</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3D 预览视图 */}
        <div 
          ref={canvasContainerRef}
          className="h-64 border-t border-[#222] bg-[#0a0a0a]"
        >
          <Canvas gl={{ preserveDrawingBuffer: true }}>
            <PerspectiveCamera makeDefault position={[0, 0, 2.5]} fov={50} />
            <Suspense fallback={null}>
              <PerspectivePlane
                corners={corners}
                textureUrl={userImage}
                sceneImage={sceneImage}
                              />
            </Suspense>
            <OrbitControls enablePan={false} minDistance={1.5} maxDistance={5} />
          </Canvas>
        </div>
      </div>
    </div>
  )
}
