import { useEffect, useRef, useState } from "react";
import cytoscape from "cytoscape";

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

interface GraphViewProps {
  onNodeClick?: (nodeId: string) => void;
}

export function GraphView({ onNodeClick }: GraphViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);

  // Load graph data from backend
  useEffect(() => {
    loadGraphData();
  }, []);

  const loadGraphData = async () => {
    try {
      // Try to load from backend
      const response = await fetch("http://127.0.0.1:8000/api/graph");
      if (response.ok) {
        const data = await response.json();
        setGraphData(data);
      } else {
        // Use mock data for demo
        setGraphData(getMockGraphData());
      }
    } catch (error) {
      console.log("Using mock graph data");
      setGraphData(getMockGraphData());
    }
  };

  const getMockGraphData = (): GraphData => ({
    nodes: [
      { id: "doc1", label: "Machine Learning Notes", type: "document" },
      { id: "doc2", label: "Neural Networks Paper", type: "document" },
      { id: "doc3", label: "Python Tutorial", type: "document" },
      { id: "concept1", label: "Deep Learning", type: "concept" },
      { id: "concept2", label: "Neural Networks", type: "concept" },
      { id: "concept3", label: "Python", type: "concept" },
      { id: "concept4", label: "TensorFlow", type: "concept" },
      { id: "entity1", label: "Yann LeCun", type: "entity" },
      { id: "entity2", label: "Andrew Ng", type: "entity" },
    ],
    edges: [
      { source: "doc1", target: "concept1", label: "discusses" },
      { source: "doc1", target: "concept2", label: "covers" },
      { source: "doc2", target: "concept2", label: "about" },
      { source: "doc2", target: "entity1", label: "authored by" },
      { source: "doc3", target: "concept3", label: "teaches" },
      { source: "concept1", target: "concept2", label: "includes" },
      { source: "concept2", target: "concept4", label: "uses" },
      { source: "entity1", target: "concept2", label: "pioneered" },
      { source: "entity2", target: "concept1", label: "teaches" },
    ],
  });

  // Initialize Cytoscape
  useEffect(() => {
    if (!containerRef.current || !graphData) return;

    const elements: cytoscape.ElementDefinition[] = [
      ...graphData.nodes.map((node) => ({
        data: {
          id: node.id,
          label: node.label,
          type: node.type,
          size: node.size || 30,
        },
      })),
      ...graphData.edges.map((edge, idx) => ({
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
        // Document nodes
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
        // Concept nodes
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
        // Entity nodes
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
        // Edges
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
        // Selected node
        {
          selector: "node:selected",
          style: {
            "border-width": 4,
            "border-color": "#fff",
            "background-opacity": 0.8,
          },
        },
        // Hover effects handled via events
      ],
      layout: {
        name: "cose",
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
      },
      minZoom: 0.3,
      maxZoom: 3,
    });

    // Event handlers
    cy.on("tap", "node", (event) => {
      const nodeId = event.target.id();
      setSelectedNode(nodeId);
      onNodeClick?.(nodeId);
    });

    cy.on("mouseover", "node", (event) => {
      event.target.style("border-width", 4);
      containerRef.current!.style.cursor = "pointer";
    });

    cy.on("mouseout", "node", (event) => {
      if (!event.target.selected()) {
        event.target.style("border-width", 2);
      }
      containerRef.current!.style.cursor = "default";
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [graphData, onNodeClick]);

  const handleReset = () => {
    cyRef.current?.fit();
  };

  const handleZoomIn = () => {
    cyRef.current?.zoom(cyRef.current.zoom() * 1.2);
  };

  const handleZoomOut = () => {
    cyRef.current?.zoom(cyRef.current.zoom() / 1.2);
  };

  const handleLayout = () => {
    cyRef.current?.layout({ name: "cose" }).run();
  };

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="mb-6">
        <h2
          className="text-3xl font-bold gradient-text mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Knowledge Graph
        </h2>
        <p style={{ color: "var(--cogni-text-secondary)" }}>
          Visualize connections between your knowledge items. Click nodes to
          explore.
        </p>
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
        {/* Legend */}
        <div
          className="absolute top-4 left-4 p-3 rounded-xl z-10"
          style={{
            background: "rgba(10, 10, 15, 0.9)",
            border: "1px solid var(--cogni-border)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ background: "#00d4ff" }}
              />
              <span
                className="text-xs"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Documents
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3"
                style={{
                  background: "#a855f7",
                  transform: "rotate(45deg)",
                }}
              />
              <span
                className="text-xs"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Concepts
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="w-0 h-0"
                style={{
                  borderLeft: "6px solid transparent",
                  borderRight: "6px solid transparent",
                  borderBottom: "10px solid #10b981",
                }}
              />
              <span
                className="text-xs"
                style={{
                  color: "var(--cogni-text-secondary)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Entities
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div
          className="absolute top-4 right-4 flex gap-2 z-10"
          style={{
            background: "rgba(10, 10, 15, 0.9)",
            borderRadius: "12px",
            padding: "8px",
            border: "1px solid var(--cogni-border)",
            backdropFilter: "blur(12px)",
          }}
        >
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>
          <button
            onClick={handleReset}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
          <button
            onClick={handleLayout}
            className="p-2 rounded-lg transition-colors"
            style={{ color: "var(--cogni-text-secondary)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--cogni-bg-hover)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          </button>
        </div>

        {/* Cytoscape Container */}
        <div ref={containerRef} className="w-full h-full" />

        {/* Selected Node Info */}
        {selectedNode && (
          <div
            className="absolute bottom-4 left-4 p-4 rounded-xl z-10 animate-slideInRight"
            style={{
              background: "rgba(10, 10, 15, 0.9)",
              border: "1px solid var(--cogni-border)",
              backdropFilter: "blur(12px)",
              maxWidth: "300px",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <h4
                className="font-semibold"
                style={{
                  color: "var(--cogni-text-primary)",
                  fontFamily: "var(--font-display)",
                }}
              >
                {graphData?.nodes.find((n) => n.id === selectedNode)?.label ||
                  "Unknown"}
              </h4>
              <button
                onClick={() => setSelectedNode(null)}
                className="p-1 rounded"
                style={{ color: "var(--cogni-text-muted)" }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <p
              className="text-sm"
              style={{
                color: "var(--cogni-text-secondary)",
                fontFamily: "var(--font-mono)",
              }}
            >
              Type:{" "}
              {graphData?.nodes.find((n) => n.id === selectedNode)?.type ||
                "unknown"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
