import { useRef, useState, useCallback } from 'react'
import { Upload, Download, RotateCcw, Image as ImageIcon, Move3D, ZoomIn, Sun, Moon, Layers, Box, GitBranch } from 'lucide-react'
import Canvas3D from './components/Canvas3D'
import MockupEditor from './components/MockupEditor'
import MockupScene3D from './components/MockupScene3D'
import FlowCanvas from './components/FlowCanvas'

type MockupSettings = {
  roughness: number
  metalness: number
  envIntensity: number
  rotation: [number, number, number]
  scale: number
}

const defaultSettings: MockupSettings = {
  roughness: 0.3,
  metalness: 0.1,
  envIntensity: 1,
  rotation: [0, 0, 0],
  scale: 1,
}

function App() {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [planeAspect, setPlaneAspect] = useState<number>(16 / 9)
  const [settings, setSettings] = useState<MockupSettings>(defaultSettings)
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'ai' | 'flow'>('2d')  // 默认 2D 模式
  const canvasContainerRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const loadImageFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件')
      return
    }

    // Revoke previous URL
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl)
    }

    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const aspect = img.width / img.height
      setPlaneAspect(aspect)
      setImageUrl(url)
    }
    img.src = url
  }, [imageUrl])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadImageFile(file)
  }, [loadImageFile])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const file = e.dataTransfer.files?.[0]
    if (file) loadImageFile(file)
  }, [loadImageFile])

  const handleExport = useCallback(() => {
    const canvas = canvasContainerRef.current?.querySelector('canvas')
    if (!canvas) {
      alert('找不到画布')
      return
    }
    
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `mockup-${Date.now()}.png`
    a.click()
  }, [])

  const handleReset = useCallback(() => {
    setSettings(defaultSettings)
  }, [])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-[#111] border-b border-[#222]">
        <div className="flex items-center gap-3">
          <Move3D className="w-7 h-7 text-violet-500" />
          <h1 className="text-xl font-semibold text-white">Mockup Generator</h1>
          
          {/* 视图切换 */}
          <div className="flex bg-[#222] rounded-lg p-1 ml-4">
            <button
              onClick={() => setViewMode('2d')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === '2d' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              2D 模板
            </button>
            <button
              onClick={() => setViewMode('ai')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'ai' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Box className="w-4 h-4" />
              AI 场景
            </button>
            <button
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === '3d' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Box className="w-4 h-4" />
              3D 简洁
            </button>
            <button
              onClick={() => setViewMode('flow')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'flow' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <GitBranch className="w-4 h-4" />
              流程图
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          
          {viewMode === '3d' && (
            <>
              <button
                onClick={handleUploadClick}
                className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors font-medium"
              >
                <Upload className="w-4 h-4" />
                上传图片
              </button>

              <button
                onClick={handleExport}
                disabled={!imageUrl}
                className="flex items-center gap-2 px-4 py-2.5 bg-[#222] hover:bg-[#333] text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                导出图片
              </button>

              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2.5 bg-[#222] hover:bg-[#333] text-white rounded-lg transition-colors font-medium"
              >
                <RotateCcw className="w-4 h-4" />
                重置
              </button>
            </>
          )}

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2.5 bg-[#222] hover:bg-[#333] text-white rounded-lg transition-colors"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {viewMode === '2d' ? (
        <MockupEditor 
          onExport={(canvas) => {
            const dataUrl = canvas.toDataURL('image/png')
            const a = document.createElement('a')
            a.href = dataUrl
            a.download = `mockup-${Date.now()}.png`
            a.click()
          }}
        />
      ) : viewMode === 'flow' ? (
        <FlowCanvas
          onExport={(canvas) => {
            const dataUrl = canvas.toDataURL('image/png')
            const a = document.createElement('a')
            a.href = dataUrl
            a.download = `flow-${Date.now()}.png`
            a.click()
          }}
        />
      ) : viewMode === 'ai' ? (
        <MockupScene3D
          onExport={(canvas) => {
            const dataUrl = canvas.toDataURL('image/png')
            const a = document.createElement('a')
            a.href = dataUrl
            a.download = `mockup-ai-${Date.now()}.png`
            a.click()
          }}
        />
      ) : (
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="w-72 bg-[#111] border-r border-[#222] p-5 overflow-y-auto">
            <div className="space-y-6">
              {/* Material Settings */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">材质设置</h3>
                
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-sm text-gray-300">粗糙度</label>
                      <span className="text-sm text-gray-500">{settings.roughness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={settings.roughness}
                      onChange={(e) => setSettings(s => ({ ...s, roughness: parseFloat(e.target.value) }))}
                      className="w-full h-2 bg-[#333] rounded-lg appearance-none cursor-pointer accent-violet-500"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-sm text-gray-300">金属度</label>
                      <span className="text-sm text-gray-500">{settings.metalness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={settings.metalness}
                      onChange={(e) => setSettings(s => ({ ...s, metalness: parseFloat(e.target.value) }))}
                      className="w-full h-2 bg-[#333] rounded-lg appearance-none cursor-pointer accent-violet-500"
                    />
                  </div>
                </div>
              </div>

              {/* Environment Settings */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">环境设置</h3>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-gray-300">环境光强度</label>
                    <span className="text-sm text-gray-500">{settings.envIntensity.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={settings.envIntensity}
                    onChange={(e) => setSettings(s => ({ ...s, envIntensity: parseFloat(e.target.value) }))}
                    className="w-full h-2 bg-[#333] rounded-lg appearance-none cursor-pointer accent-violet-500"
                  />
                </div>
              </div>

              {/* Transform Settings */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">变换设置</h3>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-gray-300">缩放</label>
                    <span className="text-sm text-gray-500">{settings.scale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.01"
                    value={settings.scale}
                    onChange={(e) => setSettings(s => ({ ...s, scale: parseFloat(e.target.value) }))}
                    className="w-full h-2 bg-[#333] rounded-lg appearance-none cursor-pointer accent-violet-500"
                  />
                </div>
              </div>

              {/* Tips */}
              <div className="mt-8 p-4 bg-[#1a1a1a] rounded-lg border border-[#333]">
                <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                  <ZoomIn className="w-4 h-4 text-violet-400" />
                  操作提示
                </h4>
                <ul className="text-xs text-gray-400 space-y-1.5">
                  <li>• 鼠标左键拖动：旋转视角</li>
                  <li>• 鼠标右键拖动：平移视角</li>
                  <li>• 滚轮：缩放</li>
                  <li>• 双击：重置视角</li>
                </ul>
              </div>
            </div>
          </aside>

          {/* Canvas Area */}
          <main 
            className="flex-1 relative"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* Drag overlay */}
            {isDragging && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-violet-500/20 border-4 border-dashed border-violet-500 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3 p-8 rounded-2xl bg-[#111]/90">
                  <Upload className="w-16 h-16 text-violet-400" />
                  <p className="text-xl font-medium text-white">释放鼠标放置图片</p>
                </div>
              </div>
            )}

            <div
              ref={canvasContainerRef}
              className="w-full h-full"
            >
              <Canvas3D
                imageUrl={imageUrl}
                planeAspect={planeAspect}
                roughness={settings.roughness}
                metalness={settings.metalness}
                envIntensity={settings.envIntensity}
                scale={settings.scale}
                isDarkMode={isDarkMode}
              />
            </div>

            {/* Empty State Overlay */}
            {!imageUrl && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-[#111]/80 backdrop-blur-sm border border-[#333]">
                  <div className="p-4 bg-violet-500/10 rounded-full">
                    <ImageIcon className="w-12 h-12 text-violet-400" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-medium text-white mb-1">拖拽图片到这里</h3>
                    <p className="text-sm text-gray-400">或点击按钮选择图片，支持 PNG、JPG 格式</p>
                  </div>
                  <button
                    onClick={handleUploadClick}
                    className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors font-medium pointer-events-auto"
                  >
                    <Upload className="w-4 h-4" />
                    选择图片
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  )
}

export default App
