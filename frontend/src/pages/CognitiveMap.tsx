/**
 * 认知地图页面 (Cognitive Map Page)
 * SVG 力导向图（Force-directed Graph）展示锚点之间的关联关系
 */
import { useEffect, useRef, useState } from "react";

// --- API 数据类型 ---
// API response types for cognitive map data

interface MapNode {
  id: string;
  title: string;
  keywords: string[];
  emotional_tags: string[];
  content_preview: string;
}

interface MapEdge {
  source: string;
  target: string;
  weight: number; // 0-1
  relation: string;
}

interface MapData {
  nodes: MapNode[];
  edges: MapEdge[];
  graph_density: number;
  cluster_count: number;
}

// --- 力导向布局数据 ---
// Layout positions computed for SVG rendering

interface LayoutNode extends MapNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface LayoutEdge extends MapEdge {
  sourceNode: LayoutNode;
  targetNode: LayoutNode;
}

// --- 常量 ---
const WIDTH = 900;
const HEIGHT = 600;
const NODE_RADIUS = 32;
const CHARGE = -800; // 节点间斥力 Repulsion force
const LINK_DISTANCE = 150; // 理想边长度 Ideal edge length

// 颜色映射：根据情感标签选色
// Color palette based on emotional tag category
const EMOTION_COLORS: Record<string, string> = {
  default: "#6366f1", // 默认靛蓝
  joy: "#f59e0b",
  hope: "#10b981",
  fear: "#ef4444",
  sorrow: "#8b5cf6",
  love: "#ec4899",
  anger: "#f97316",
  calm: "#06b6d4",
};

function pickColor(tags: string[]): string {
  for (const tag of tags) {
    const lower = tag.toLowerCase();
    for (const [key, color] of Object.entries(EMOTION_COLORS)) {
      if (lower.includes(key)) return color;
    }
  }
  return EMOTION_COLORS.default;
}

function edgeWidth(weight: number): number {
  return 1 + weight * 4; // 1-5px
}

function edgeOpacity(weight: number): number {
  return 0.25 + weight * 0.5; // 0.25-0.75
}

export function CognitiveMap() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [data, setData] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<LayoutNode | null>(null);
  const [deepAnalysis, setDeepAnalysis] = useState(false);

  // 力导向模拟的引用
  // Refs for simulation state
  const simRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const nodesRef = useRef<LayoutNode[]>([]);

  // 加载数据
  // Fetch cognitive map data from API
  const fetchData = async (deep: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (deep) params.set("deep_analysis", "true");
      params.set("min_weight", "0.1");

      const res = await fetch(`/api/anchors/map?${params}`);
      if (!res.ok) throw new Error(`API ${res.status}`);
      const json: MapData = await res.json();
      setData(json);
      initLayout(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load cognitive map");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(deepAnalysis);
    return () => {
      if (simRef.current) clearInterval(simRef.current);
    };
  }, [deepAnalysis]);

  // 初始化力导向布局
  // Initialize force-directed layout positions
  const initLayout = (mapData: MapData) => {
    // 停止旧模拟 Stop previous simulation
    if (simRef.current) clearInterval(simRef.current);

    // 创建布局节点：随机初始位置（中心附近）
    // Create layout nodes with random initial positions near center
    const layoutNodes: LayoutNode[] = mapData.nodes.map((n) => ({
      ...n,
      x: WIDTH / 2 + (Math.random() - 0.5) * 200,
      y: HEIGHT / 2 + (Math.random() - 0.5) * 200,
      vx: 0,
      vy: 0,
    }));

    const nodeMap = new Map(layoutNodes.map((n) => [n.id, n]));
    const layoutEdges: LayoutEdge[] = mapData.edges
      .map((e) => {
        const src = nodeMap.get(e.source);
        const tgt = nodeMap.get(e.target);
        return src && tgt ? { ...e, sourceNode: src, targetNode: tgt } : null;
      })
      .filter((e): e is LayoutEdge => e !== null);

    nodesRef.current = layoutNodes;

    // 力导向模拟循环（简单版：斥力+引力+阻尼）
    // Force-directed simulation loop (simplified: repulsion + attraction + damping)
    let tick = 0;
    const maxTicks = 200;
    const damping = 0.85;
    const centerForce = 0.01;

    simRef.current = setInterval(() => {
      if (tick >= maxTicks) {
        if (simRef.current) clearInterval(simRef.current);
        return;
      }
      tick++;

      // 斥力：所有节点对之间的库仑力
      // Repulsion: Coulomb force between all node pairs
      for (let i = 0; i < layoutNodes.length; i++) {
        for (let j = i + 1; j < layoutNodes.length; j++) {
          const dx = layoutNodes[j].x - layoutNodes[i].x;
          const dy = layoutNodes[j].y - layoutNodes[i].y;
          const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.1);
          const force = CHARGE / (dist * dist);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          layoutNodes[i].vx -= fx;
          layoutNodes[i].vy -= fy;
          layoutNodes[j].vx += fx;
          layoutNodes[j].vy += fy;
        }
      }

      // 引力：边连接的节点之间的弹簧力
      // Attraction: Spring force between connected nodes
      for (const edge of layoutEdges) {
        const dx = edge.targetNode.x - edge.sourceNode.x;
        const dy = edge.targetNode.y - edge.sourceNode.y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.1);
        const displacement = dist - LINK_DISTANCE;
        const force = displacement * 0.03 * edge.weight; // 强关联 = 更强拉力
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        edge.sourceNode.vx += fx;
        edge.sourceNode.vy += fy;
        edge.targetNode.vx -= fx;
        edge.targetNode.vy -= fy;
      }

      // 中心引力 + 速度更新 + 阻尼
      // Center gravity + velocity update + damping
      for (const node of layoutNodes) {
        node.vx += (WIDTH / 2 - node.x) * centerForce;
        node.vy += (HEIGHT / 2 - node.y) * centerForce;
        node.vx *= damping;
        node.vy *= damping;
        node.x += node.vx;
        node.y += node.vy;

        // 边界约束 Boundary constraint
        node.x = Math.max(NODE_RADIUS, Math.min(WIDTH - NODE_RADIUS, node.x));
        node.y = Math.max(NODE_RADIUS, Math.min(HEIGHT - NODE_RADIUS, node.y));
      }
    }, 16); // ~60fps
  };

  // --- 渲染 ---

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        <span className="ml-3 text-gray-500">加载认知地图中...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 mb-4">加载失败: {error}</p>
        <button
          onClick={() => fetchData(deepAnalysis)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          重试
        </button>
      </div>
    );
  }

  if (!data || data.nodes.length === 0) {
    return (
      <div className="p-8 text-center text-gray-400">
        <p className="text-5xl mb-4">🗺️</p>
        <p className="text-lg mb-2">暂无认知锚点</p>
        <p className="text-sm">先去「认知锚点」页面创建几个锚点，这里就会出现你的认知地图</p>
      </div>
    );
  }

  const layoutNodes = nodesRef.current;
  const nodeMap = new Map(layoutNodes.map((n) => [n.id, n]));
  const layoutEdges = data.edges
    .map((e) => {
      const src = nodeMap.get(e.source);
      const tgt = nodeMap.get(e.target);
      return src && tgt ? { ...e, sourceNode: src, targetNode: tgt } : null;
    })
    .filter((e): e is LayoutEdge => e !== null);

  return (
    <div className="space-y-4">
      {/* 工具栏 Toolbar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800">
            🗺️ 认知地图（Cognitive Map）
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            {data.nodes.length} 个锚点 · {data.edges.length} 条关联 ·{" "}
            图密度 {data.graph_density} · 约 {data.cluster_count} 个认知聚类
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={deepAnalysis}
            onChange={(e) => setDeepAnalysis(e.target.checked)}
            className="rounded"
          />
          🤖 AI 深度分析（Deep Analysis）
        </label>
      </div>

      {/* SVG 画布 */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full h-auto"
          style={{ maxHeight: "600px" }}
        >
          {/* 背景网格 Background grid */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#f3f4f6"
                strokeWidth="0.5"
              />
            </pattern>
            {/* 渐变阴影 Gradient shadow for edges */}
            <filter id="nodeShadow">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
            </filter>
          </defs>

          <rect width={WIDTH} height={HEIGHT} fill="url(#grid)" />

          {/* 边（连线）Edges */}
          {layoutEdges.map((edge, i) => (
            <g key={`edge-${i}`}>
              <line
                x1={edge.sourceNode.x}
                y1={edge.sourceNode.y}
                x2={edge.targetNode.x}
                y2={edge.targetNode.y}
                stroke="#cbd5e1"
                strokeWidth={edgeWidth(edge.weight)}
                opacity={edgeOpacity(edge.weight)}
              />
              {/* 边上显示权重标签 Weight label on edge */}
              {edge.weight > 0.4 && (
                <text
                  x={(edge.sourceNode.x + edge.targetNode.x) / 2}
                  y={(edge.sourceNode.y + edge.targetNode.y) / 2 - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#94a3b8"
                  className="pointer-events-none select-none"
                >
                  {Math.round(edge.weight * 100)}%
                </text>
              )}
            </g>
          ))}

          {/* 节点 Nodes */}
          {layoutNodes.map((node) => {
            const color = pickColor(node.emotional_tags);
            const isSelected = selectedNode?.id === node.id;
            const charCount = node.content_preview.length;

            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedNode(isSelected ? null : node)
                }
                filter="url(#nodeShadow)"
              >
                {/* 选中光环 Selected ring */}
                {isSelected && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={NODE_RADIUS + 5}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeDasharray="6 3"
                    className="animate-spin-slow"
                  />
                )}
                {/* 节点圆 Node circle */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={NODE_RADIUS}
                  fill={isSelected ? color : "white"}
                  stroke={color}
                  strokeWidth={isSelected ? 3 : 2}
                  className="transition-colors duration-200"
                />
                {/* 内容预览字符数指示条 Content size indicator */}
                {charCount > 0 && (
                  <rect
                    x={node.x - NODE_RADIUS + 8}
                    y={node.y - NODE_RADIUS + 5}
                    width={(NODE_RADIUS - 8) * 2 * Math.min(charCount / 200, 1)}
                    height="3"
                    rx="1.5"
                    fill={color}
                    opacity="0.3"
                  />
                )}
                {/* 标题文本 Title text */}
                <text
                  x={node.x}
                  y={node.y + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill={isSelected ? "white" : "#374151"}
                  className="select-none pointer-events-none"
                >
                  {node.title.length > 6
                    ? node.title.slice(0, 6) + "…"
                    : node.title}
                </text>
                {/* 情感标签数徽章 Emotional tag count badge */}
                {node.emotional_tags.length > 0 && (
                  <g>
                    <circle
                      cx={node.x + NODE_RADIUS - 6}
                      cy={node.y - NODE_RADIUS + 6}
                      r="9"
                      fill={color}
                      opacity="0.9"
                    />
                    <text
                      x={node.x + NODE_RADIUS - 6}
                      y={node.y - NODE_RADIUS + 10}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="white"
                      className="select-none pointer-events-none"
                    >
                      {node.emotional_tags.length}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 图例 Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>节点大小 = 锚点</span>
        <span>连线粗细 = 关联强度</span>
        <span>右上角数字 = 情感标签数</span>
        <span>颜色 = 情感类别</span>
      </div>

      {/* 选中节点详情 Selected node detail */}
      {selectedNode && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">{selectedNode.title}</h3>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none"
            >
              ✕
            </button>
          </div>
          {selectedNode.content_preview && (
            <p className="text-sm text-gray-500 italic">
              「{selectedNode.content_preview}
              {selectedNode.content_preview.length >= 100 ? "…" : ""}」
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {selectedNode.keywords.map((kw) => (
              <span
                key={kw}
                className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium"
              >
                #{kw}
              </span>
            ))}
            {selectedNode.emotional_tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 bg-pink-50 text-pink-700 rounded text-xs font-medium"
              >
                ❤ {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
