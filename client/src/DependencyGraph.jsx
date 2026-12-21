
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

function DependencyGraph({ graph }) {
  const graphNodes = (graph?.nodes || []).map((node, index) => ({
    id: node.id,
    position: {
      x: (index % 3) * 280,
      y: Math.floor(index / 3) * 170,
    },
    data: {
      label: node.label || node.id,
    },
    style: {
      background: "#152238",
      color: "#f1f5f9",
      border: "1px solid #60a5fa",
      borderRadius: "10px",
      padding: "14px",
      width: 190,
      fontSize: "13px",
    },
  }));

  const graphEdges = (graph?.edges || []).map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "smoothstep",
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#4ade80",
    },
    style: {
      stroke: "#4ade80",
      strokeWidth: 2,
    },
  }));

  if (graphNodes.length === 0) {
    return <p>No files available to display.</p>;
  }

  return (
    <div className="dependency-graph-canvas">
      <ReactFlow
        nodes={graphNodes}
        edges={graphEdges}
        fitView
        nodesConnectable={false}
        elementsSelectable
      >
        <Background color="#35445d" gap={18} size={1} />
        <Controls />
        <MiniMap nodeColor="#60a5fa" />
      </ReactFlow>
    </div>
  );
}

export default DependencyGraph;
