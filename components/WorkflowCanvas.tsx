"use client";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

const initialNodes: Node[] = [
  {
    id: "1",
    position: { x: 100, y: 180 },
    data: {
      label: "New email received",
    },
  },
  {
    id: "2",
    position: { x: 450, y: 180 },
    data: {
      label: "Understand email",
    },
  },
  {
    id: "3",
    position: { x: 800, y: 350 },
    data: {
      label: "Archive quietly",
    },
  },
];

const initialEdges: Edge[] = [
  {
    id: "1-2",
    source: "1",
    target: "2",
  },
  {
    id: "2-3",
    source: "2",
    target: "3",
  },
];

export default function WorkflowCanvas() {
  return (
    <div className="w-full h-full">

      <ReactFlow
        nodes={initialNodes}
        edges={initialEdges}
        fitView
      >

        <Background />

        <Controls />

        <MiniMap />

      </ReactFlow>

    </div>
  );
    }