import { useState, useRef } from 'react'
import {
  Square,
  Circle,
  StickyNote,
  Type,
  Image as ImageIcon,
  Trash2,
  ZoomIn,
  ZoomOut,
  MousePointer,
  Minus,
  Download,
  Plus,
} from 'lucide-react'

type NodeType = 'rect' | 'circle' | 'sticky' | 'text' | 'image'

type FlowNode = {
  id: string
  type: NodeType
  x: number
  y: number
  width: number
  height: number
  text: string
  color: string
  imageUrl?: string
}

type Connection = {
  id: string
  fromId: string
  toId: string
  fromSide: 'top' | 'right' | 'bottom' | 'left'
  toSide: 'top' | 'right' | 'bottom' | 'left'
}

type Props = {
  onExport: (canvas: HTMLCanvasElement) => void
}

const NODE_COLORS = [
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#F59E0B', // amber
  '#10B981', // emerald
  '#3B82F6', // blue
  '#EF4444', // red
  '#6B7280', // gray
]

const DEFAULT_NODE_PROPS: Record<NodeType, Partial<FlowNode>> = {
  rect: { width: 160, height: 80, color: '#8B5CF6', text: '矩形' },
  circle: { width: 100, height: 100, color: '#EC4899', text: '圆形' },
  sticky: { width: 180, height: 140, color: '#FEF08A', text: '便签内容...' },
  text: { width: 200, height: 40, color: 'transparent', text: '输入文字' },
  image: { width: 200, height: 150, color: '#1a1a1a', text: '' },
}

export default function FlowCanvas({ onExport }: Props) {
  const [nodes, setNodes] = useState<FlowNode[]>([])
  const [connections, setConnections] = useState<Connection[]>([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedTool, setSelectedTool] = useState<'select' | 'connect'>('select')
  const [connectingFrom, setConnectingFrom] = useState<{ nodeId: string; side: string } | null>(null)
  const [dragLineEnd, setDragLineEnd] = useState<{ x: number; y: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 生成唯一 ID
  const generateId = () => `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

  // 添加节点
  const addNode = (type: NodeType) => {
    const props = DEFAULT_NODE_PROPS[type]
    const newNode: FlowNode = {
      id: generateId(),
      type,
      x: 400 + Math.random() * 100 - pan.x / zoom,
      y: 300 + Math.random() * 100 - pan.y / zoom,
      width: props.width!,
      height: props.height!,
      text: props.text!,
      color: props.color!,
    }
    setNodes([...nodes, newNode])
    setSelectedNodeId(newNode.id)
  }

  // 删除节点
  const deleteNode = (id: string) => {
    setNodes(nodes.filter(n => n.id !== id))
    setConnections(connections.filter(c => c.fromId !== id && c.toId !== id))
    if (selectedNodeId === id) setSelectedNodeId(null)
  }

  // 更新节点
  const updateNode = (id: string, updates: Partial<FlowNode>) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, ...updates } : n))
  }

  // 获取连接点位置
  const getConnectionPoint = (node: FlowNode, side: string) => {
    const centerX = node.x + node.width / 2
    const centerY = node.y + node.height / 2
    
    switch (side) {
      case 'top': return { x: centerX, y: node.y }
      case 'right': return { x: node.x + node.width, y: centerY }
      case 'bottom': return { x: centerX, y: node.y + node.height }
      case 'left': return { x: node.x, y: centerY }
      default: return { x: centerX, y: centerY }
    }
  }

  // 处理节点拖拽
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if (selectedTool === 'connect') return
    e.stopPropagation()
    
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return

    setSelectedNodeId(nodeId)
    
    const startX = e.clientX
    const startY = e.clientY
    const nodeStartX = node.x
    const nodeStartY = node.y

    const handleMouseMove = (moveE: MouseEvent) => {
      const dx = (moveE.clientX - startX) / zoom
      const dy = (moveE.clientY - startY) / zoom
      updateNode(nodeId, { x: nodeStartX + dx, y: nodeStartY + dy })
    }

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  // 开始拖拽连线
  const handleConnectionPointMouseDown = (e: React.MouseEvent, nodeId: string, side: string) => {
    e.stopPropagation()
    e.preventDefault()
    
    const node = nodes.find(n => n.id === nodeId)
    if (!node) return
    
    setConnectingFrom({ nodeId, side })
    
    // 获取起点位置
    const startPoint = getConnectionPoint(node, side)
    setDragLineEnd({ x: startPoint.x, y: startPoint.y })
    
    const handleMouseMove = (moveE: MouseEvent) => {
      if (!canvasRef.current) return
      const rect = canvasRef.current.getBoundingClientRect()
      const x = (moveE.clientX - rect.left - pan.x) / zoom
      const y = (moveE.clientY - rect.top - pan.y) / zoom
      setDragLineEnd({ x, y })
    }
    
    const handleMouseUp = (upE: MouseEvent) => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      
      // 检查是否在另一个连接点上释放
      const target = upE.target as HTMLElement
      const targetNodeId = target.dataset.nodeId
      const targetSide = target.dataset.side
      
      if (targetNodeId && targetSide && targetNodeId !== nodeId) {
        const newConnection: Connection = {
          id: generateId(),
          fromId: nodeId,
          toId: targetNodeId,
          fromSide: side as Connection['fromSide'],
          toSide: targetSide as Connection['toSide'],
        }
        setConnections(prev => [...prev, newConnection])
      }
      
      setConnectingFrom(null)
      setDragLineEnd(null)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  // 处理画布平移
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.target !== canvasRef.current) return
    setSelectedNodeId(null)
    
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsPanning(true)
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
    }
  }

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y })
    }
  }

  const handleCanvasMouseUp = () => {
    setIsPanning(false)
  }

  // 处理缩放
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      setZoom(Math.min(Math.max(zoom * delta, 0.25), 3))
    }
  }

  // 上传图片
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    const url = URL.createObjectURL(file)
    const newNode: FlowNode = {
      id: generateId(),
      type: 'image',
      x: 400 - pan.x / zoom,
      y: 300 - pan.y / zoom,
      width: 200,
      height: 150,
      text: '',
      color: '#1a1a1a',
      imageUrl: url,
    }
    setNodes([...nodes, newNode])
    setSelectedNodeId(newNode.id)
  }

  // 导出为图片
  const handleExport = () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 1920
    canvas.height = 1080
    
    // 背景
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // 绘制连接线
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 2
    connections.forEach(conn => {
      const fromNode = nodes.find(n => n.id === conn.fromId)
      const toNode = nodes.find(n => n.id === conn.toId)
      if (!fromNode || !toNode) return

      const from = getConnectionPoint(fromNode, conn.fromSide)
      const to = getConnectionPoint(toNode, conn.toSide)

      ctx.beginPath()
      ctx.moveTo(from.x + 400, from.y + 200)
      ctx.lineTo(to.x + 400, to.y + 200)
      ctx.stroke()
    })

    // 绘制节点
    nodes.forEach(node => {
      const x = node.x + 400
      const y = node.y + 200

      ctx.fillStyle = node.color
      if (node.type === 'circle') {
        ctx.beginPath()
        ctx.ellipse(x + node.width / 2, y + node.height / 2, node.width / 2, node.height / 2, 0, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(x, y, node.width, node.height)
      }

      // 文字
      if (node.text) {
        ctx.fillStyle = node.type === 'sticky' ? '#000' : '#fff'
        ctx.font = '14px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(node.text, x + node.width / 2, y + node.height / 2)
      }
    })

    onExport(canvas)
  }

  // 渲染节点
  const renderNode = (node: FlowNode) => {
    const isSelected = selectedNodeId === node.id
    const isEditing = editingNodeId === node.id

    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      left: node.x,
      top: node.y,
      width: node.width,
      height: node.height,
      cursor: selectedTool === 'select' ? 'move' : 'crosshair',
    }

    const connectionPoints = ['top', 'right', 'bottom', 'left'].map(side => {
      const point = getConnectionPoint(node, side)
      return (
        <div
          key={side}
          data-node-id={node.id}
          data-side={side}
          className={`absolute w-4 h-4 rounded-full border-2 transition-all cursor-crosshair z-10 ${
            connectingFrom?.nodeId === node.id && connectingFrom?.side === side
              ? 'bg-violet-500 border-white scale-125'
              : 'bg-white border-gray-400 hover:border-violet-500 hover:bg-violet-100 hover:scale-125'
          }`}
          style={{
            left: point.x - node.x - 8,
            top: point.y - node.y - 8,
          }}
          onMouseDown={(e) => handleConnectionPointMouseDown(e, node.id, side)}
        />
      )
    })

    const content = (
      <>
        {node.type === 'image' && node.imageUrl ? (
          <img src={node.imageUrl} alt="" className="w-full h-full object-cover rounded-lg" />
        ) : isEditing ? (
          <textarea
            autoFocus
            value={node.text}
            onChange={(e) => updateNode(node.id, { text: e.target.value })}
            onBlur={() => setEditingNodeId(null)}
            className="w-full h-full bg-transparent text-center resize-none outline-none"
            style={{ color: node.type === 'sticky' ? '#000' : '#fff' }}
          />
        ) : (
          <div 
            className="w-full h-full flex items-center justify-center text-sm"
            onDoubleClick={() => setEditingNodeId(node.id)}
            style={{ color: node.type === 'sticky' ? '#000' : '#fff' }}
          >
            {node.text}
          </div>
        )}
        
        {/* 连接点 - 选中、连线模式或正在拖拽连线时显示 */}
        {(isSelected || selectedTool === 'connect' || connectingFrom) && connectionPoints}
        
        {/* 删除按钮 */}
        {isSelected && (
          <button
            className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600"
            onClick={(e) => {
              e.stopPropagation()
              deleteNode(node.id)
            }}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </>
    )

    if (node.type === 'circle') {
      return (
        <div
          key={node.id}
          style={{
            ...baseStyle,
            borderRadius: '50%',
            backgroundColor: node.color,
            border: isSelected ? '2px solid #8B5CF6' : 'none',
            boxShadow: isSelected ? '0 0 0 2px rgba(139,92,246,0.3)' : 'none',
          }}
          onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
          onClick={() => setSelectedNodeId(node.id)}
        >
          {content}
        </div>
      )
    }

    return (
      <div
        key={node.id}
        style={{
          ...baseStyle,
          backgroundColor: node.color,
          borderRadius: node.type === 'sticky' ? 4 : 8,
          border: isSelected ? '2px solid #8B5CF6' : 'none',
          boxShadow: node.type === 'sticky' 
            ? '2px 2px 8px rgba(0,0,0,0.2)' 
            : isSelected ? '0 0 0 2px rgba(139,92,246,0.3)' : 'none',
        }}
        onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
        onClick={() => setSelectedNodeId(node.id)}
      >
        {content}
      </div>
    )
  }

  // 渲染连接线
  const renderConnections = () => {
    return connections.map(conn => {
      const fromNode = nodes.find(n => n.id === conn.fromId)
      const toNode = nodes.find(n => n.id === conn.toId)
      if (!fromNode || !toNode) return null

      const from = getConnectionPoint(fromNode, conn.fromSide)
      const to = getConnectionPoint(toNode, conn.toSide)

      // 计算贝塞尔曲线控制点
      const dx = to.x - from.x
      const cx1 = from.x + dx * 0.5
      const cy1 = from.y
      const cx2 = to.x - dx * 0.5
      const cy2 = to.y

      return (
        <g key={conn.id}>
          <path
            d={`M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`}
            fill="none"
            stroke="#666"
            strokeWidth="2"
            className="hover:stroke-violet-500 cursor-pointer"
            onClick={() => setConnections(connections.filter(c => c.id !== conn.id))}
          />
          {/* 箭头 */}
          <circle cx={to.x} cy={to.y} r="4" fill="#666" />
        </g>
      )
    })
  }

  return (
    <div className="flex h-full">
      {/* 左侧工具栏 */}
      <div className="w-16 bg-[#111] border-r border-[#222] flex flex-col items-center py-4 gap-2">
        {/* 选择工具 */}
        <button
          onClick={() => { setSelectedTool('select'); setConnectingFrom(null) }}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            selectedTool === 'select' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:bg-[#222]'
          }`}
          title="选择工具"
        >
          <MousePointer className="w-5 h-5" />
        </button>

        {/* 连线工具 */}
        <button
          onClick={() => setSelectedTool('connect')}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
            selectedTool === 'connect' ? 'bg-violet-600 text-white' : 'text-gray-400 hover:bg-[#222]'
          }`}
          title="连线工具"
        >
          <Minus className="w-5 h-5 rotate-45" />
        </button>

        <div className="w-8 h-px bg-[#333] my-2" />

        {/* 添加节点 */}
        <button
          onClick={() => addNode('rect')}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="添加矩形"
        >
          <Square className="w-5 h-5" />
        </button>

        <button
          onClick={() => addNode('circle')}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="添加圆形"
        >
          <Circle className="w-5 h-5" />
        </button>

        <button
          onClick={() => addNode('sticky')}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="添加便签"
        >
          <StickyNote className="w-5 h-5" />
        </button>

        <button
          onClick={() => addNode('text')}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="添加文字"
        >
          <Type className="w-5 h-5" />
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="添加图片"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        <div className="flex-1" />

        {/* 缩放控制 */}
        <button
          onClick={() => setZoom(Math.min(zoom * 1.2, 3))}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="放大"
        >
          <ZoomIn className="w-5 h-5" />
        </button>

        <div className="text-xs text-gray-500">{Math.round(zoom * 100)}%</div>

        <button
          onClick={() => setZoom(Math.max(zoom * 0.8, 0.25))}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors"
          title="缩小"
        >
          <ZoomOut className="w-5 h-5" />
        </button>

        <button
          onClick={handleExport}
          className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-400 hover:bg-[#222] hover:text-white transition-colors mt-2"
          title="导出"
        >
          <Download className="w-5 h-5" />
        </button>
      </div>

      {/* 画布区域 */}
      <div 
        ref={canvasRef}
        className="flex-1 bg-[#0a0a0a] overflow-hidden relative"
        style={{ cursor: isPanning ? 'grabbing' : selectedTool === 'connect' ? 'crosshair' : 'default' }}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        onWheel={handleWheel}
      >
        {/* 网格背景 */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)',
            backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        />

        {/* 可变换的内容区域 */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            position: 'absolute',
            width: '100%',
            height: '100%',
          }}
        >
          {/* 连接线 SVG */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: 'visible' }}>
            <g style={{ pointerEvents: 'auto' }}>
              {renderConnections()}
            </g>
            
            {/* 拖拽中的临时连线 */}
            {connectingFrom && dragLineEnd && (() => {
              const fromNode = nodes.find(n => n.id === connectingFrom.nodeId)
              if (!fromNode) return null
              const from = getConnectionPoint(fromNode, connectingFrom.side)
              const to = dragLineEnd
              const dx = to.x - from.x
              const cx1 = from.x + dx * 0.5
              const cy1 = from.y
              const cx2 = to.x - dx * 0.5
              const cy2 = to.y
              return (
                <g>
                  <path
                    d={`M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`}
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="2"
                    strokeDasharray="6,4"
                    className="animate-pulse"
                  />
                  <circle cx={to.x} cy={to.y} r="6" fill="#8B5CF6" className="animate-pulse" />
                </g>
              )
            })()}
          </svg>

          {/* 节点 */}
          {nodes.map(renderNode)}
        </div>

        {/* 提示 */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center text-gray-500">
              <Plus className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">点击左侧工具添加节点</p>
              <p className="text-sm opacity-70 mt-1">使用连线工具连接节点</p>
            </div>
          </div>
        )}

        {/* 连线状态提示 */}
        {connectingFrom && dragLineEnd && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-violet-600 text-white px-4 py-2 rounded-lg text-sm shadow-lg">
            拖拽到另一个节点的连接点松开
          </div>
        )}
      </div>

      {/* 右侧属性面板 */}
      {selectedNodeId && (
        <div className="w-56 bg-[#111] border-l border-[#222] p-4">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">属性</h3>
          
          {(() => {
            const node = nodes.find(n => n.id === selectedNodeId)
            if (!node) return null

            return (
              <div className="space-y-4">
                {/* 颜色选择 */}
                {node.type !== 'image' && (
                  <div>
                    <label className="text-xs text-gray-400 block mb-2">颜色</label>
                    <div className="flex gap-2 flex-wrap">
                      {NODE_COLORS.map(color => (
                        <button
                          key={color}
                          className={`w-6 h-6 rounded-full border-2 ${
                            node.color === color ? 'border-white' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => updateNode(node.id, { color })}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* 尺寸 */}
                <div>
                  <label className="text-xs text-gray-400 block mb-2">尺寸</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={node.width}
                      onChange={(e) => updateNode(node.id, { width: parseInt(e.target.value) || 50 })}
                      className="w-full bg-[#222] border border-[#333] rounded px-2 py-1 text-white text-sm"
                    />
                    <span className="text-gray-500">×</span>
                    <input
                      type="number"
                      value={node.height}
                      onChange={(e) => updateNode(node.id, { height: parseInt(e.target.value) || 50 })}
                      className="w-full bg-[#222] border border-[#333] rounded px-2 py-1 text-white text-sm"
                    />
                  </div>
                </div>

                {/* 位置 */}
                <div>
                  <label className="text-xs text-gray-400 block mb-2">位置</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={Math.round(node.x)}
                      onChange={(e) => updateNode(node.id, { x: parseInt(e.target.value) || 0 })}
                      className="w-full bg-[#222] border border-[#333] rounded px-2 py-1 text-white text-sm"
                    />
                    <input
                      type="number"
                      value={Math.round(node.y)}
                      onChange={(e) => updateNode(node.id, { y: parseInt(e.target.value) || 0 })}
                      className="w-full bg-[#222] border border-[#333] rounded px-2 py-1 text-white text-sm"
                    />
                  </div>
                </div>

                {/* 删除 */}
                <button
                  onClick={() => deleteNode(node.id)}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  删除节点
                </button>
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}
