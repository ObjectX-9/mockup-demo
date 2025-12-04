import { useState, useRef, useCallback } from 'react'
import { Image as ImageIcon, Move, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

type MockupTemplate = {
  id: string
  name: string
  image: string
  dropZone: {
    x: number      // percentage
    y: number
    width: number
    height: number
    rotation?: number
  }
}

// 预设 Mockup 模板
const mockupTemplates: MockupTemplate[] = [
  {
    id: 'business-card',
    name: '名片',
    image: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=800&h=600&fit=crop',
    dropZone: { x: 25, y: 30, width: 50, height: 35, rotation: -5 }
  },
  {
    id: 'phone-screen',
    name: '手机屏幕',
    image: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&h=600&fit=crop',
    dropZone: { x: 35, y: 15, width: 30, height: 65 }
  },
  {
    id: 'poster-frame',
    name: '海报框',
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e35ca?w=800&h=600&fit=crop',
    dropZone: { x: 20, y: 10, width: 60, height: 75 }
  },
  {
    id: 'laptop-screen',
    name: '笔记本屏幕',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&h=600&fit=crop',
    dropZone: { x: 15, y: 12, width: 70, height: 55 }
  },
]

type PlacedImage = {
  url: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  scale: number
}

type Props = {
  onExport: (canvas: HTMLCanvasElement) => void
}

export default function MockupEditor({ onExport }: Props) {
  const [selectedTemplate, setSelectedTemplate] = useState<MockupTemplate>(mockupTemplates[0])
  const [userImage, setUserImage] = useState<string | null>(null)
  const [placedImage, setPlacedImage] = useState<PlacedImage | null>(null)
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [, setIsDraggingImage] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 加载用户图片
  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    setUserImage(url)
    setPlacedImage(null) // 重置已放置的图片
  }, [])

  // 文件选择
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadImage(file)
  }

  // 拖拽到素材区
  const handleMaterialDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) loadImage(file)
  }

  // 开始拖拽用户图片
  const handleImageDragStart = (e: React.DragEvent) => {
    if (!userImage) return
    e.dataTransfer.setData('text/plain', 'user-image')
    setIsDraggingImage(true)
  }

  // 拖拽到 Mockup 区域
  const handleMockupDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingOver(true)
  }

  const handleMockupDragLeave = () => {
    setIsDraggingOver(false)
  }

  // 放置到 Mockup
  const handleMockupDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingOver(false)
    setIsDraggingImage(false)

    if (!userImage || !containerRef.current) return

    const dropZone = selectedTemplate.dropZone

    // 计算放置位置（居中于放置区域）
    setPlacedImage({
      url: userImage,
      x: dropZone.x,
      y: dropZone.y,
      width: dropZone.width,
      height: dropZone.height,
      rotation: dropZone.rotation || 0,
      scale: 1,
    })
  }

  // 拖拽移动已放置的图片
  const handlePlacedImageMouseDown = (e: React.MouseEvent) => {
    if (!placedImage || !containerRef.current) return
    e.preventDefault()
    
    const rect = containerRef.current.getBoundingClientRect()
    const startX = ((e.clientX - rect.left) / rect.width) * 100
    const startY = ((e.clientY - rect.top) / rect.height) * 100
    
    setDragOffset({
      x: startX - placedImage.x,
      y: startY - placedImage.y
    })

    const handleMouseMove = (moveE: MouseEvent) => {
      const newX = ((moveE.clientX - rect.left) / rect.width) * 100 - dragOffset.x
      const newY = ((moveE.clientY - rect.top) / rect.height) * 100 - dragOffset.y
      
      setPlacedImage(prev => prev ? {
        ...prev,
        x: Math.max(0, Math.min(100 - prev.width, newX)),
        y: Math.max(0, Math.min(100 - prev.height, newY))
      } : null)
    }

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  // 缩放已放置的图片
  const handleScaleChange = (delta: number) => {
    setPlacedImage(prev => prev ? {
      ...prev,
      scale: Math.max(0.5, Math.min(2, prev.scale + delta))
    } : null)
  }

  // 重置图片位置
  const handleResetPosition = () => {
    if (!placedImage) return
    const dropZone = selectedTemplate.dropZone
    setPlacedImage({
      ...placedImage,
      x: dropZone.x,
      y: dropZone.y,
      width: dropZone.width,
      height: dropZone.height,
      rotation: dropZone.rotation || 0,
      scale: 1,
    })
  }

  // 导出合成图片
  const handleExport = () => {
    if (!containerRef.current) return
    
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 1376
    canvas.height = 768

    const mockupImg = new Image()
    mockupImg.crossOrigin = 'anonymous'
    mockupImg.onload = () => {
      ctx.drawImage(mockupImg, 0, 0, canvas.width, canvas.height)

      if (placedImage) {
        const userImg = new Image()
        userImg.crossOrigin = 'anonymous'
        userImg.onload = () => {
          const x = (placedImage.x / 100) * canvas.width
          const y = (placedImage.y / 100) * canvas.height
          const w = (placedImage.width / 100) * canvas.width * placedImage.scale
          const h = (placedImage.height / 100) * canvas.height * placedImage.scale

          ctx.save()
          ctx.translate(x + w / 2, y + h / 2)
          ctx.rotate((placedImage.rotation * Math.PI) / 180)
          ctx.drawImage(userImg, -w / 2, -h / 2, w, h)
          ctx.restore()

          onExport(canvas)
        }
        userImg.src = placedImage.url
      } else {
        onExport(canvas)
      }
    }
    mockupImg.src = selectedTemplate.image
  }

  return (
    <div className="flex h-full">
      {/* 左侧：素材区 */}
      <div className="w-64 bg-[#111] border-r border-[#222] p-4 flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">素材</h3>
        
        {/* 用户图片上传区 */}
        <div
          className="border-2 border-dashed border-[#333] rounded-xl p-4 hover:border-violet-500/50 transition-colors cursor-pointer"
          onDrop={handleMaterialDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          
          {userImage ? (
            <div
              draggable
              onDragStart={handleImageDragStart}
              onDragEnd={() => setIsDraggingImage(false)}
              className="relative group cursor-grab active:cursor-grabbing"
            >
              <img
                src={userImage}
                alt="用户图片"
                className="w-full h-32 object-cover rounded-lg"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                <Move className="w-6 h-6 text-white" />
                <span className="text-white text-xs ml-2">拖到右侧</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-4 text-gray-500">
              <ImageIcon className="w-8 h-8" />
              <span className="text-xs">点击或拖拽上传图片</span>
            </div>
          )}
        </div>

        {/* 模板选择 */}
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mt-4">Mockup 模板</h3>
        <div className="grid grid-cols-2 gap-2">
          {mockupTemplates.map(template => (
            <button
              key={template.id}
              onClick={() => {
                setSelectedTemplate(template)
                setPlacedImage(null)
              }}
              className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                selectedTemplate.id === template.id
                  ? 'border-violet-500'
                  : 'border-transparent hover:border-[#444]'
              }`}
            >
              <img
                src={template.image}
                alt={template.name}
                className="w-full h-16 object-cover"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="text-white text-xs font-medium">{template.name}</span>
              </div>
            </button>
          ))}
        </div>

        {/* 图片调整控制 */}
        {placedImage && (
          <div className="mt-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">调整</h3>
            <div className="flex gap-2">
              <button
                onClick={() => handleScaleChange(-0.1)}
                className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#222] hover:bg-[#333] rounded-lg text-white text-sm"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleScaleChange(0.1)}
                className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#222] hover:bg-[#333] rounded-lg text-white text-sm"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetPosition}
                className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#222] hover:bg-[#333] rounded-lg text-white text-sm"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-gray-500">
              缩放: {(placedImage.scale * 100).toFixed(0)}%
            </div>
          </div>
        )}

        {/* 导出按钮 */}
        <button
          onClick={handleExport}
          disabled={!placedImage}
          className="mt-auto py-3 bg-violet-600 hover:bg-violet-700 disabled:bg-[#333] disabled:text-gray-500 text-white rounded-lg font-medium transition-colors"
        >
          导出图片
        </button>
      </div>

      {/* 右侧：Mockup 预览区 */}
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0a0a0a]">
        <div
          ref={containerRef}
          className={`relative max-w-4xl w-full aspect-video rounded-xl overflow-hidden shadow-2xl transition-all ${
            isDraggingOver ? 'ring-4 ring-violet-500 ring-opacity-50' : ''
          }`}
          onDragOver={handleMockupDragOver}
          onDragLeave={handleMockupDragLeave}
          onDrop={handleMockupDrop}
        >
          {/* Mockup 背景 */}
          <img
            src={selectedTemplate.image}
            alt={selectedTemplate.name}
            className="w-full h-full object-cover"
          />

          {/* 放置区域指示 */}
          {!placedImage && (
            <div
              className={`absolute border-2 border-dashed rounded-lg flex items-center justify-center transition-all ${
                isDraggingOver
                  ? 'border-violet-500 bg-violet-500/20'
                  : 'border-white/30 bg-white/5'
              }`}
              style={{
                left: `${selectedTemplate.dropZone.x}%`,
                top: `${selectedTemplate.dropZone.y}%`,
                width: `${selectedTemplate.dropZone.width}%`,
                height: `${selectedTemplate.dropZone.height}%`,
                transform: `rotate(${selectedTemplate.dropZone.rotation || 0}deg)`,
              }}
            >
              <div className="text-center text-white/70">
                <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm font-medium">将图片拖放到这里</p>
              </div>
            </div>
          )}

          {/* 已放置的图片 */}
          {placedImage && (
            <div
              className="absolute cursor-move select-none"
              style={{
                left: `${placedImage.x}%`,
                top: `${placedImage.y}%`,
                width: `${placedImage.width * placedImage.scale}%`,
                height: `${placedImage.height * placedImage.scale}%`,
                transform: `rotate(${placedImage.rotation}deg)`,
              }}
              onMouseDown={handlePlacedImageMouseDown}
            >
              <img
                src={placedImage.url}
                alt="用户图片"
                className="w-full h-full object-cover rounded shadow-lg"
                draggable={false}
              />
              {/* 边框指示 */}
              <div className="absolute inset-0 border-2 border-violet-500/50 rounded pointer-events-none" />
              {/* 角标 */}
              <div className="absolute -top-1 -left-1 w-3 h-3 bg-violet-500 rounded-full" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-violet-500 rounded-full" />
              <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-violet-500 rounded-full" />
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-violet-500 rounded-full" />
            </div>
          )}

          {/* 拖拽覆盖层 */}
          {isDraggingOver && (
            <div className="absolute inset-0 bg-violet-500/10 backdrop-blur-[1px] flex items-center justify-center">
              <div className="bg-[#111]/90 px-6 py-4 rounded-xl">
                <p className="text-white font-medium">释放鼠标放置图片</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 隐藏的导出 canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
