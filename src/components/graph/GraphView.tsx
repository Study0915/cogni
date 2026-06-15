import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape, { LayoutOptions } from "cytoscape";
import { API_ENDPOINTS } from "../../config/api";
import { get } from "../../utils/apiClient";

interface GraphNode {
  id: string;
  label: string;
  type: "document" | "concept" | "entity";
  size?: number;
}

interface GraphEdge {
  source: string;
  target: string;
  label?: string;
  weight?: number;
}

interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function GraphView() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [layout, setLayout] = useState("cose");
  const [filter, setFilter] = useState<string | null>(null);
  const [graphSearchQuery, setGraphSearchQuery] = useState("");

  const highlightedNodeIds = useMemo(() => {
    if (!graphSearchQuery.trim()) return new Set<string>();
    const query = graphSearchQuery.toLowerCase();
    return new Set(
      (graphData?.nodes || [])
        .filter((node) => node.label.toLowerCase().includes(query))
        .map((node) => node.id)
    );
  }, [graphData?.nodes, graphSearchQuery]);

  useEffect(() => {
    loadGraphData();
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadGraphData = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await get<GraphData>(API_ENDPOINTS.graph);
      setGraphData(data);
    } catch (error) {
      console.error("Failed to load graph data:", error);
      setLoadError("Failed to load graph data. Is the sidecar running?");
      setGraphData({ nodes: [], edges: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!containerRef.current || !graphData) return;

    const filteredNodes = filter
      ? graphData.nodes.filter((n) => n.type === filter)
      : graphData.nodes;
    const filteredNodeIds = new Set(filteredNodes.map((n) => n.id));
    const filteredEdges = graphData.edges.filter(
      (e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target)
    );

    const elements: cytoscape.ElementDefinition[] = [
      ...filteredNodes.map((node) => ({
        data: {
          id: node.id,
          label: node.label,
          type: node.type,
          size: node.size || 30,
          highlighted: highlightedNodeIds.has(node.id),
        },
      })),
      ...filteredEdges.map((edge, idx) => ({
        data: {
          id: `e${idx}`,
          source: edge.source,
          target: edge.target,
          label: edge.label || "",
          weight: edge.weight || 1,
        },
      })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node[type="document"]',
          style: {
            "background-color": "#00d4ff",
            "border-color": "#00a8cc",
            "border-width": 2,
            label: "data(label)",
            "text-wrap": "ellipsis",
            "text-max-width": "120px",
            "font-size": "10px",
            "font-family": "'Outfit', sans-serif",
            color: "#e4e4ef",
            "text-valign": "bottom",
            "text-margin-y": 8,
            width: 40,
            height: 40,
          },
        },
        {
          selector: 'node[type="concept"]',
          style: {
            "background-color": "#a855f7",
            "border-color": "#9333ea",
            "border-width": 2,
            label: "data(label)",
            "text-wrap": "ellipsis",
            "text-max-width": "120px",
            "font-size": "10px",
            "font-family": "'Outfit', sans-serif",
            color: "#e4e4ef",
            "text-valign": "bottom",
            "text-margin-y": 8,
            shape: "diamond",
            width: 35,
            height: 35,
          },
        },
        {
          selector: 'node[type="entity"]',
          style: {
            "background-color": "#10b981",
            "border-color": "#059669",
            "border-width": 2,
            label: "data(label)",
            "text-wrap": "ellipsis",
            "text-max-width": "120px",
            "font-size": "10px",
            "font-family": "'Outfit', sans-serif",
            color: "#e4e4ef",
            "text-valign": "bottom",
            "text-margin-y": 8,
            shape: "triangle",
            width: 35,
            height: 35,
          },
        },
        {
          selector: "edge",
          style: {
            width: 2,
            "line-color": "#2d2d45",
            "target-arrow-color": "#2d2d45",
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
            label: "data(label)",
            "font-size": "8px",
            "font-family": "'Space Mono', monospace",
            color: "#555570",
            "text-rotation": "autorotate",
            "text-margin-y": -10,
          },
        },
        {
          selector: "node:selected",
          style: {
            "border-width": 4,
            "border-color": "#fff",
            "background-opacity": 0.8,
          },
        },
        {
          selector: "node.highlighted",
          style: {
            "border-width": 3,
            "border-color": "#00d4ff",
            "background-opacity": 0.9,
          },
        },
        {
          selector: 'node[?highlighted]',
          style: {
            'border-width': 3,
            'border-color': '#00d4ff',
            'background-color': '#1a3a4a',
          },
        },
        {
          selector: "edge.highlighted",
          style: {
            "line-color": "#00d4ff",
            "target-arrow-color": "#00d4ff",
            width: 3,
          },
        },
      ],
      layout: {
        name: layout,
        idealEdgeLength: 120,
        nodeOverlap: 20,
        refresh: 20,
        fit: true,
        padding: 30,
        randomize: false,
        componentSpacing: 60,
        nodeRepulsion: 4000,
        edgeElasticity: 100,
        nestingFactor: 5,
        gravity: 80,
        numIter: 1000,
        animate: true,
        animationDuration: 500,
      } as LayoutOptions,
      minZoom: 0.3,
      maxZoom: 3,
    });

    cy.on("tap", "node", (event) => {
      const nodeId = event.target.id();
      setSelectedNode(nodeId);

      // Highlight connected nodes
      cy.elements().removeClass("highlighted");
      event.target.addClass("highlighted");
      event.target.connectedEdges().addClass("highlighted");
      event.target.neighborhood("node").addClass("highlighted");
    });

    cy.on("tap", (event) => {
      if (event.target === cy) {
        setSelectedNode(null);
        cy.elements().removeClass("highlighted");
      }
    });

    cy.on("mouseover", "node", (event) => {
      event.target.style("border-width", 4);
      containerRef.current!.style.cursor = "pointer";
    });

    cy.on("mouseout", "node", (event) => {
      if (!event.target.selected() && !event.target.hasClass("highlighted")) {
        event.target.style("border-width", 2);
      }
      containerRef.current!.style.cursor = "default";
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [graphData, layout, filter, highlightedNodeIds]);

  const handleReset = () => {
    cyRef.current?.fit();
  };

  const handleZoomIn = () => {
    cyRef.current?.zoom(cyRef.current.zoom() * 1.2);
  };

  const handleZoomOut = () => {
    cyRef.current?.zoom(cyRef.current.zoom() / 1.2);
  };

  const handleLayout = (newLayout: string) => {
    setLayout(newLayout);
  };

  const getNodeInfo = () => {
    if (!selectedNode || !graphData) return null;
    return graphData.nodes.find((n) => n.id === selectedNode);
  };

  const getConnectedNodes = () => {
    if (!selectedNode || !graphData) return [];
    const connected = new Set<string>();
    graphData.edges.forEach((e) => {
      if (e.source === selectedNode) connected.add(e.target);
      if (e.target === selectedNode) connected.add(e.source);
    });
    return graphData.nodes.filter((n) => connected.has(n.id));
  };

  const nodeInfo = getNodeInfo();
  const connectedNodes = getConnectedNodes();

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2
            className="text-3xl font-bold gradient-text mb-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Knowledge Graph
          </h2>
          <p style={{ color: "var(--cogni-text-secondary)" }}>
            {loading
              ? "Loading..."
              : loadError
                ? loadError
                : `${graphData?.nodes.length || 0} nodes, ${graphData?.edges.length || 0} connections`}
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex gap-2">
          {[
            { id: null, label: "All", color: "var(--cogni-text-secondary)" },
            { id: "document", label: "Documents", color: "#00d4ff" },
            { id: "concept", label: "Concepts", color: "#a855f7" },
            { id: "entity", label: "Entities", color: "#10b981" },
          ].map((item) => (
            <button
              key={item.id || "all"}
              onClick={() => setFilter(item.id)}
              className="px-3 py-1.5 rounded-lg text-sm transition-all"
              style={{
                background: filter === item.id ? `${item.color}20` : "var(--cogni-bg-surface)",
                color: filter === item.id ? item.color : "var(--cogni-text-secondary)",
                border: `1px solid ${filter === item.id ? item.color : "var(--cogni-border)"}`,
                fontFamily: "var(--font-display)",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Graph Container */}
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: "var(--cogni-bg-surface)",
          border: "1px solid var(--cogni-border)",
          height: "calc(100vh - 280px)",
          minHeight: "400px",
        }}
      >
        {/* Search */}
        <div className="absolute top-4 left-4 z-10">
          <input
            type="text"
            value={graphSearchQuery}
            onChange={(e) => setGraphSearchQuery(e.target.value)}
            placeholder="Search graph nodes..."
            className="px-3 py-2 rounded-lg text-sm bg-gray-800 border border-gray-600 text-white outline-none focus:border-cyan-500 w-64"
          />
        </div>

        {/* Legend */}
        <div
          className="absolute top-16 left-4 p-3 rounded-xl z-10"
          style={{
            background: "rgba(10, 10, 15, 0.9)",
            border: "1px solid var(--cogni-border)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: "#00d4ff" }} />
              <span className="text-xs" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-mono)" }}>
                Documents
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3" style={{ background: "#a855f7", transform: "rotate(45deg)" }} />
              <span className="text-xs" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-mono)" }}>
                Concepts
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="w-0 h-0"
                style={{
                  borderLeft: "5px solid transparent",
                  borderRight: "5px solid transparent",
                  borderBottom: "8px solid #10b981",
                }}
              />
              <span className="text-xs" style={{ color: "var(--cogni-text-secondary)", fontFamily: "var(--font-mono)" }}>
                Entities
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div
          className="absolute top-4 right-4 flex flex-col gap-2 z-10"
          style={{
            background: "rgba(10, 10, 15, 0.9)",
            borderRadius: "12px",
            padding: "8px",
            border: "1px solid var(--cogni-border)",
            backdropFilter: "blur(12px)",
          }}
        >
          <button onClick={handleZoomIn} className="p-2 rounded-lg transition-colors" style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cogni-bg-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
          <button onClick={handleZoomOut} className="p-2 rounded-lg transition-colors" style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cogni-bg-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
          <div className="w-full h-px" style={{ background: "var(--cogni-border)" }} />
          <button onClick={handleReset} className="p-2 rounded-lg transition-colors" style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cogni-bg-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
            </svg>
          </button>
          <button onClick={() => handleLayout(layout === "cose" ? "circle" : "cose")} className="p-2 rounded-lg transition-colors" style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "var(--cogni-bg-hover)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
            </svg>
          </button>
        </div>

        {/* Cytoscape Container */}
        <div ref={containerRef} className="w-full h-full" />

        {/* Empty state - only show when not in error state */}
        {!loading && !loadError && graphData && graphData.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="text-center">
              <svg
                className="mx-auto mb-4"
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--cogni-text-muted)"
                strokeWidth="1.5"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12h8" />
                <path d="M12 8v8" />
              </svg>
              <p
                className="text-lg mb-2"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                No graph data yet
              </p>
              <p
                className="text-sm"
                style={{
                  color: "var(--cogni-text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Import and index knowledge items to build the graph
              </p>
            </div>
          </div>
        )}

        {/* Selected Node Info Panel */}
        {selectedNode && nodeInfo && (
          <div
            className="absolute bottom-4 left-4 p-4 rounded-xl z-10 animate-slideInRight"
            style={{
              background: "rgba(10, 10, 15, 0.95)",
              border: "1px solid var(--cogni-border)",
              backdropFilter: "blur(12px)",
              maxWidth: "320px",
              minWidth: "250px",
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    background: nodeInfo.type === "document" ? "#00d4ff" : nodeInfo.type === "concept" ? "#a855f7" : "#10b981",
                  }}
                />
                <span
                  className="text-xs uppercase"
                  style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}
                >
                  {nodeInfo.type}
                </span>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 rounded"
                style={{ color: "var(--cogni-text-muted)" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <h4
              className="font-semibold mb-3"
              style={{ color: "var(--cogni-text-primary)", fontFamily: "var(--font-display)" }}
            >
              {nodeInfo.label}
            </h4>
            {connectedNodes.length > 0 && (
              <div>
                <p className="text-xs mb-2" style={{ color: "var(--cogni-text-muted)", fontFamily: "var(--font-mono)" }}>
                  Connected to:
                </p>
                <div className="flex flex-wrap gap-1">
                  {connectedNodes.slice(0, 5).map((node) => (
                    <span
                      key={node.id}
                      className="text-xs px-2 py-1 rounded-lg cursor-pointer"
                      style={{
                        background: "var(--cogni-bg-elevated)",
                        color: "var(--cogni-text-secondary)",
                        fontFamily: "var(--font-mono)",
                      }}
                      onClick={() => setSelectedNode(node.id)}
                    >
                      {node.label}
                    </span>
                  ))}
                  {connectedNodes.length > 5 && (
                    <span className="text-xs px-2 py-1" style={{ color: "var(--cogni-text-muted)" }}>
                      +{connectedNodes.length - 5} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
