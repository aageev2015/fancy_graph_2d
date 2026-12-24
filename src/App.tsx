import { useRef, useState } from 'react'
import './App.css'

type Point = { x: number; y: number }
type NodeType = { id: string; name: string; color: string; shape: 'circle' | 'square' | 'diamond' | 'star' }
type BranchType = { id: string; name: string; color: string; style: 'rectangular' | 'curvy'; cross: boolean }
type GraphNode = Point & { id: string; name: string; typeId: string }
type GraphBranch = { id: string; from: string; to: string; typeId: string }

const nodeTypes: NodeType[] = [
  { id: 'star', name: 'Star', color: '#f7c66b', shape: 'star' },
  { id: 'planet', name: 'Planet', color: '#63a8ff', shape: 'circle' },
  { id: 'moon', name: 'Moon', color: '#c9d4e7', shape: 'circle' },
  { id: 'galaxy', name: 'Galaxy', color: '#bb89f6', shape: 'diamond' },
]

const branchTypes: BranchType[] = [
  { id: 'orbit', name: 'Orbit', color: '#7c96b8', style: 'curvy', cross: false },
  { id: 'route', name: 'Route', color: '#50c6a7', style: 'rectangular', cross: true },
]

const initialNodes: GraphNode[] = [
  { id: 'n1', name: 'Sol', typeId: 'star', x: 500, y: 320 },
  { id: 'n2', name: 'Earth', typeId: 'planet', x: 720, y: 220 },
  { id: 'n3', name: 'Mars', typeId: 'planet', x: 760, y: 430 },
  { id: 'n4', name: 'Moon', typeId: 'moon', x: 865, y: 185 },
]

const initialBranches: GraphBranch[] = [
  { id: 'b1', from: 'n1', to: 'n2', typeId: 'orbit' },
  { id: 'b2', from: 'n1', to: 'n3', typeId: 'route' },
  { id: 'b3', from: 'n2', to: 'n4', typeId: 'orbit' },
]

function App() {
  const [nodes, setNodes] = useState(initialNodes)
  const [branches, setBranches] = useState(initialBranches)
  const [customNodeTypes, setCustomNodeTypes] = useState<NodeType[]>([])
  const [customBranchTypes, setCustomBranchTypes] = useState<BranchType[]>([])
  const allNodeTypes = [...nodeTypes, ...customNodeTypes]
  const allBranchTypes = [...branchTypes, ...customBranchTypes]

  const [selectedNodes, setSelectedNodes] = useState<string[]>([])
  const [highlightedNodes, setHighlightedNodes] = useState<string[]>([])
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null)
  const [readonly, setReadonly] = useState(false)
  const [tool, setTool] = useState<'select' | 'node' | 'branch'>('select')
  const [branchStart, setBranchStart] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 })
  const [dragNode, setDragNode] = useState<string | null>(null)
  const [panning, setPanning] = useState<Point | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const [newNodeName, setNewNodeName] = useState('')
  const [newNodeColor, setNewNodeColor] = useState('#f7a8c4')
  const [newNodeShape, setNewNodeShape] = useState<NodeType['shape']>('circle')
  const [newBranchName, setNewBranchName] = useState('')
  const [newBranchColor, setNewBranchColor] = useState('#8ab4f8')
  const [newBranchStyle, setNewBranchStyle] = useState<BranchType['style']>('curvy')
  const [newBranchCross, setNewBranchCross] = useState(false)
  const [depth, setDepth] = useState(3)
  const [minNodes, setMinNodes] = useState(2)
  const [maxNodes, setMaxNodes] = useState(5)

  const selectedNode = nodes.find((node) => node.id === selectedNodes.at(-1))
  const selectedEdge = branches.find((branch) => branch.id === selectedBranch)

  function getSvgPoint(clientX: number, clientY: number): Point {
    const rect = svgRef.current!.getBoundingClientRect()
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    }
  }

  function addNode(point: Point) {
    if (readonly) return
    const type = allNodeTypes[0]
    const node: GraphNode = {
      id: `n${Date.now()}`,
      name: `New node ${nodes.length + 1}`,
      typeId: type.id,
      x: point.x,
      y: point.y,
    }
    setNodes((current) => [...current, node])
    setSelectedNodes([node.id])
  }

  function onCanvasClick(event: React.MouseEvent<SVGSVGElement>) {
    if (tool === 'node') addNode(getSvgPoint(event.clientX, event.clientY))
  }

  function onNodeClick(event: React.MouseEvent, nodeId: string) {
    event.stopPropagation()
    if (readonly) {
      setSelectedNodes([nodeId])
      return
    }
    if (tool === 'branch') {
      if (!branchStart) {
        setBranchStart(nodeId)
      } else if (branchStart !== nodeId) {
        setBranches((current) => [
          ...current,
          { id: `b${Date.now()}`, from: branchStart, to: nodeId, typeId: allBranchTypes[0].id },
        ])
        setBranchStart(null)
        setTool('select')
      }
      return
    }
    setSelectedNodes((current) =>
      event.shiftKey ? (current.includes(nodeId) ? current.filter((id) => id !== nodeId) : [...current, nodeId]) : [nodeId],
    )
    setSelectedBranch(null)
  }

  function onNodePointerDown(event: React.PointerEvent, nodeId: string) {
    event.stopPropagation()
    if (readonly || tool !== 'select') return
    setDragNode(nodeId)
  }

  function onCanvasPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (dragNode && !readonly) {
      const point = getSvgPoint(event.clientX, event.clientY)
      setNodes((current) => current.map((node) => (node.id === dragNode ? { ...node, ...point } : node)))
    } else if (panning) {
      setPan({ x: event.clientX - panning.x, y: event.clientY - panning.y })
    }
  }

  function onCanvasPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.target === event.currentTarget || (event.target as Element).classList.contains('canvas-grid')) {
      setPanning({ x: event.clientX - pan.x, y: event.clientY - pan.y })
      if (!event.shiftKey) setSelectedNodes([])
    }
  }

  function deleteSelection() {
    if (readonly) return
    setNodes((current) => current.filter((node) => !selectedNodes.includes(node.id)))
    setBranches((current) =>
      current.filter(
        (branch) =>
          !selectedNodes.includes(branch.from) &&
          !selectedNodes.includes(branch.to) &&
          (!selectedBranch || branch.id !== selectedBranch),
      ),
    )
    setSelectedNodes([])
    setSelectedBranch(null)
  }

  function updateSelectedNode(patch: Partial<GraphNode>) {
    if (readonly) return
    setNodes((current) => current.map((node) => (selectedNodes.includes(node.id) ? { ...node, ...patch } : node)))
  }

  function updateSelectedBranch(patch: Partial<GraphBranch>) {
    if (readonly || !selectedBranch) return
    setBranches((current) => current.map((branch) => (branch.id === selectedBranch ? { ...branch, ...patch } : branch)))
  }

  function toggleHighlighted() {
    setHighlightedNodes((current) =>
      selectedNodes.every((id) => current.includes(id))
        ? current.filter((id) => !selectedNodes.includes(id))
        : [...new Set([...current, ...selectedNodes])],
    )
  }

  function generateGraph() {
    if (readonly) return
    const generated: GraphNode[] = []
    const edges: GraphBranch[] = []
    let id = 1
    let previous: GraphNode[] = []

    for (let level = 0; level < depth; level += 1) {
      const count = level === 0 ? 1 : minNodes + Math.floor(Math.random() * (Math.max(minNodes, maxNodes) - minNodes + 1))
      const levelNodes: GraphNode[] = []
      for (let index = 0; index < count; index += 1) {
        const node: GraphNode = {
          id: `g${id}`,
          name: level === 0 ? 'Galactic core' : `Group ${level}.${index + 1}`,
          typeId: level === 0 ? 'galaxy' : level === 1 ? 'star' : index % 2 ? 'moon' : 'planet',
          x: 180 + level * 280,
          y: 260 + (index - (count - 1) / 2) * 150,
        }
        id += 1
        levelNodes.push(node)
      }
      levelNodes.forEach((node) => {
        if (previous.length) {
          const parent = previous[Math.floor(Math.random() * previous.length)]
          edges.push({ id: `gb${edges.length + 1}`, from: parent.id, to: node.id, typeId: allBranchTypes[edges.length % allBranchTypes.length].id })
        }
      })
      generated.push(...levelNodes)
      previous = levelNodes
    }
    setNodes(generated)
    setBranches(edges)
    setSelectedNodes([])
    setHighlightedNodes([])
    setSelectedBranch(null)
  }

  function getBranchPath(branch: GraphBranch) {
    const from = nodes.find((node) => node.id === branch.from)
    const to = nodes.find((node) => node.id === branch.to)
    if (!from || !to) return ''
    const type = allBranchTypes.find((item) => item.id === branch.typeId)
    if (type?.style === 'rectangular') {
      const middleX = (from.x + to.x) / 2
      return `M ${from.x} ${from.y} L ${middleX} ${from.y} L ${middleX} ${to.y} L ${to.x} ${to.y}`
    }
    const middleX = (from.x + to.x) / 2
    return `M ${from.x} ${from.y} C ${middleX} ${from.y}, ${middleX} ${to.y}, ${to.x} ${to.y}`
  }

  function navigateBranch(branchId: string) {
    const branch = branches.find((item) => item.id === branchId)
    if (!branch) return
    setSelectedBranch(branchId)
    setSelectedNodes((current) => {
      if (current.length === 1) {
        const opposite = current[0] === branch.from ? branch.to : branch.from
        return [opposite]
      }
      return [branch.to]
    })
  }

  function addNodeType() {
    if (!newNodeName.trim()) return
    setCustomNodeTypes((current) => [
      ...current,
      { id: `custom-node-${Date.now()}`, name: newNodeName.trim(), color: newNodeColor, shape: newNodeShape },
    ])
    setNewNodeName('')
  }

  function addBranchType() {
    if (!newBranchName.trim()) return
    setCustomBranchTypes((current) => [
      ...current,
      { id: `custom-branch-${Date.now()}`, name: newBranchName.trim(), color: newBranchColor, style: newBranchStyle, cross: newBranchCross },
    ])
    setNewBranchName('')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">FG</div>
          <div>
            <strong>Fancy Graph</strong>
            <span>2D workspace</span>
          </div>
        </div>
        <div className="topbar-actions">
          <label className="readonly-toggle">
            <input type="checkbox" checked={readonly} onChange={(event) => setReadonly(event.target.checked)} />
            <span>Read-only</span>
          </label>
          <button className="icon-button" title="Zoom out" onClick={() => setZoom((value) => Math.max(0.35, value - 0.1))}>−</button>
          <span className="zoom-value">{Math.round(zoom * 100)}%</span>
          <button className="icon-button" title="Zoom in" onClick={() => setZoom((value) => Math.min(2.5, value + 0.1))}>+</button>
          <button className="icon-button" title="Reset view" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }}>⌂</button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-section">
            <h2>Tools</h2>
            <div className="tool-grid">
              <button className={tool === 'select' ? 'tool active' : 'tool'} onClick={() => setTool('select')} disabled={readonly}>↖<span>Select</span></button>
              <button className={tool === 'node' ? 'tool active' : 'tool'} onClick={() => setTool('node')} disabled={readonly}>●<span>Node</span></button>
              <button className={tool === 'branch' ? 'tool active' : 'tool'} onClick={() => setTool('branch')} disabled={readonly}>⌁<span>Branch</span></button>
            </div>
          </div>

          <div className="sidebar-section">
            <h2>Node palette</h2>
            {allNodeTypes.map((type) => (
              <div className="palette-row" key={type.id}>
                <span className={`palette-node ${type.shape}`} style={{ background: type.color }} />
                <span>{type.name}</span>
              </div>
            ))}
            {!readonly && (
              <div className="palette-form">
                <input aria-label="Node type name" placeholder="New node type" value={newNodeName} onChange={(event) => setNewNodeName(event.target.value)} />
                <input aria-label="Node type color" type="color" value={newNodeColor} onChange={(event) => setNewNodeColor(event.target.value)} />
                <select aria-label="Node shape" value={newNodeShape} onChange={(event) => setNewNodeShape(event.target.value as NodeType['shape'])}>
                  <option value="circle">Circle</option>
                  <option value="square">Square</option>
                  <option value="diamond">Diamond</option>
                </select>
                <button onClick={addNodeType}>Add</button>
              </div>
            )}
          </div>

          <div className="sidebar-section">
            <h2>Branch palette</h2>
            {allBranchTypes.map((type) => (
              <div className="palette-row" key={type.id}>
                <span className="palette-line" style={{ background: type.color }} />
                <span>{type.name}</span>
                <small>{type.style}</small>
              </div>
            ))}
            {!readonly && (
              <div className="palette-form branch-form">
                <input aria-label="Branch type name" placeholder="New branch type" value={newBranchName} onChange={(event) => setNewBranchName(event.target.value)} />
                <input aria-label="Branch type color" type="color" value={newBranchColor} onChange={(event) => setNewBranchColor(event.target.value)} />
                <select aria-label="Branch style" value={newBranchStyle} onChange={(event) => setNewBranchStyle(event.target.value as BranchType['style'])}>
                  <option value="curvy">Curvy</option>
                  <option value="rectangular">Rectangular</option>
                </select>
                <label><input type="checkbox" checked={newBranchCross} onChange={(event) => setNewBranchCross(event.target.checked)} /> Cross node</label>
                <button onClick={addBranchType}>Add</button>
              </div>
            )}
          </div>

          {!readonly && (
            <div className="sidebar-section">
              <h2>Random generator</h2>
              <label className="number-field">Depth <input type="number" min="1" max="8" value={depth} onChange={(event) => setDepth(Number(event.target.value))} /></label>
              <div className="range-fields">
                <label>Min <input type="number" min="1" max="20" value={minNodes} onChange={(event) => setMinNodes(Number(event.target.value))} /></label>
                <label>Max <input type="number" min="1" max="20" value={maxNodes} onChange={(event) => setMaxNodes(Number(event.target.value))} /></label>
              </div>
              <button className="generate-button" onClick={generateGraph}>Generate graph</button>
            </div>
          )}
        </aside>

        <section className="canvas-panel">
          <div className="canvas-toolbar">
            <span>{nodes.length} nodes</span>
            <span>{branches.length} branches</span>
            {selectedNodes.length > 0 && <span className="selection-count">{selectedNodes.length} selected</span>}
            <button disabled={readonly || (!selectedNodes.length && !selectedBranch)} onClick={toggleHighlighted}>☆ Highlight</button>
            <button className="delete-button" disabled={readonly || (!selectedNodes.length && !selectedBranch)} onClick={deleteSelection}>Delete</button>
          </div>

          <svg
            ref={svgRef}
            className="graph-canvas"
            onClick={onCanvasClick}
            onPointerDown={onCanvasPointerDown}
            onPointerMove={onCanvasPointerMove}
            onPointerUp={() => { setDragNode(null); setPanning(null) }}
            onPointerLeave={() => { setDragNode(null); setPanning(null) }}
            onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.max(0.35, Math.min(2.5, value + (event.deltaY < 0 ? 0.08 : -0.08)))) }}
          >
            <defs>
              <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="#314b67" />
              </pattern>
            </defs>
            <rect className="canvas-grid" width="100%" height="100%" fill="url(#grid)" />
            <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
              {branches.map((branch) => {
                const type = allBranchTypes.find((item) => item.id === branch.typeId) ?? allBranchTypes[0]
                const selected = selectedBranch === branch.id
                return (
                  <g key={branch.id} className="branch" onClick={(event) => { event.stopPropagation(); navigateBranch(branch.id) }}>
                    <path d={getBranchPath(branch)} fill="none" stroke="transparent" strokeWidth="18" />
                    <path
                      d={getBranchPath(branch)}
                      fill="none"
                      stroke={selected ? '#ffffff' : type.color}
                      strokeWidth={selected ? 5 : 3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={type.cross ? '9 7' : undefined}
                      opacity={selected ? 1 : 0.9}
                    />
                  </g>
                )
              })}
              {nodes.map((node) => {
                const type = allNodeTypes.find((item) => item.id === node.typeId) ?? allNodeTypes[0]
                const selected = selectedNodes.includes(node.id)
                const highlighted = highlightedNodes.includes(node.id)
                const shapeProps = { fill: type.color, stroke: highlighted ? '#ffd166' : selected ? '#ffffff' : type.color, strokeWidth: highlighted ? 6 : selected ? 4 : 2 }
                return (
                  <g
                    key={node.id}
                    className="graph-node"
                    transform={`translate(${node.x} ${node.y})`}
                    onPointerDown={(event) => onNodePointerDown(event, node.id)}
                    onClick={(event) => onNodeClick(event, node.id)}
                  >
                    {selected && <circle r="32" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />}
                    {type.shape === 'square' ? (
                      <rect x="-21" y="-21" width="42" height="42" rx="8" {...shapeProps} />
                    ) : type.shape === 'diamond' ? (
                      <polygon points="0,-26 26,0 0,26 -26,0" {...shapeProps} />
                    ) : type.id === 'star' ? (
                      <polygon points="0,-24 7,-8 24,-8 11,4 16,22 0,12 -16,22 -11,4 -24,-8 -7,-8" {...shapeProps} />
                    ) : (
                      <circle r="23" {...shapeProps} />
                    )}
                    {type.id === 'planet' && <ellipse rx="32" ry="8" fill="none" stroke={type.color} strokeWidth="3" transform="rotate(-18)" />}
                    <text y="43" textAnchor="middle">{node.name}</text>
                  </g>
                )
              })}
            </g>
          </svg>

          {(selectedNode || selectedEdge) && (
            <div className="inspector">
              <div className="inspector-title">
                <strong>{selectedNode ? 'Node' : 'Branch'} properties</strong>
                <button onClick={() => { setSelectedNodes([]); setSelectedBranch(null) }}>×</button>
              </div>
              {selectedNode && (
                <>
                  <label>Name<input disabled={readonly} value={selectedNode.name} onChange={(event) => updateSelectedNode({ name: event.target.value })} /></label>
                  <label>Type
                    <select disabled={readonly} value={selectedNode.typeId} onChange={(event) => updateSelectedNode({ typeId: event.target.value })}>
                      {allNodeTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                    </select>
                  </label>
                </>
              )}
              {selectedEdge && (
                <label>Branch type
                  <select disabled={readonly} value={selectedEdge.typeId} onChange={(event) => updateSelectedBranch({ typeId: event.target.value })}>
                    {allBranchTypes.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                  </select>
                </label>
              )}
              {readonly && <div className="readonly-note">Read-only mode is active</div>}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default App
