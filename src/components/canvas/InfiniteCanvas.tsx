"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlowProvider,
  SelectionMode,
  addEdge,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type NodeTypes,
  type OnConnectEnd,
  type OnConnectStartParams,
} from "reactflow";
import HairlineEdge from "./HairlineEdge";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { CanvasEmpty } from "./CanvasEmpty";
import { CanvasStatusBar } from "./CanvasStatusBar";
import { CanvasToolRail } from "./CanvasToolRail";
import { LibraryDrawer } from "./LibraryDrawer";
import { NodeGenerateCabin } from "./NodeGenerateCabin";
import { MaterialNode } from "./nodes/MaterialNode";
import { PromptNode } from "./nodes/PromptNode";
import { ShotNode } from "./nodes/ShotNode";
import { StillNode } from "./nodes/StillNode";
import { StoryboardNode } from "./nodes/StoryboardNode";
import type { CanvasNodeData } from "./nodes/canvas-node-shared";
import { autoLayoutGraph } from "@/lib/project/layout";
import { useProjectStore } from "@/lib/project/project-store";
import type { CanvasNodeType } from "@/lib/project/types";
import { useUiStore } from "@/lib/ui/ui-store";

const nodeTypes: NodeTypes = {
  prompt: PromptNode,
  material: MaterialNode,
  storyboard: StoryboardNode,
  still: StillNode,
  shot: ShotNode,
};

const edgeTypes = { hairline: HairlineEdge };

const defaultEdgeOptions = {
  type: "hairline",
  animated: false,
  markerEnd: { type: MarkerType.ArrowClosed, color: "#ffffff", width: 12, height: 12 },
};

function toRfNodes(projectNodes: Array<{ id: string; type: string; position: { x: number; y: number }; data: CanvasNodeData }>): Node<CanvasNodeData>[] {
  return projectNodes.map((node) => ({
    id: node.id,
    type: node.type,
    position: node.position,
    data: { ...node.data, kind: node.type as CanvasNodeType },
  }));
}

function CanvasInner() {
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);
  const persistNodePositions = useProjectStore((s) => s.persistNodePositions);
  const addCanvasNode = useProjectStore((s) => s.addCanvasNode);
  const undoCanvas = useProjectStore((s) => s.undoCanvas);
  const redoCanvas = useProjectStore((s) => s.redoCanvas);
  const pushCanvasUndo = useProjectStore((s) => s.pushCanvasUndo);
  const setSelectedNodeId = useUiStore((s) => s.setSelectedNodeId);
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const setRoute = useUiStore((s) => s.setRoute);
  const handMode = useUiStore((s) => s.handMode);
  const minimapOpen = useUiStore((s) => s.minimapOpen);
  const snapToGrid = useUiStore((s) => s.snapToGrid);
  const { screenToFlowPosition, getViewport } = useReactFlow();
  const spawnOffset = useRef(0);
  const [nodes, setNodes] = useState<Node<CanvasNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [menu, setMenu] = useState<{ x: number; y: number; nodeId?: string; create?: boolean; flow?: { x: number; y: number }; sourceId?: string } | null>(null);
  const [guides, setGuides] = useState<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);
  const pendingConnect = useRef<OnConnectStartParams | null>(null);
  const epoch = project?.graphEpoch ?? 0;
  const projectId = project?.id;

  useEffect(() => {
    if (!project) return;
    setNodes(toRfNodes(project.graph.nodes.map((node) => ({ ...node, data: { ...node.data, kind: node.type } }))));
    setEdges(project.graph.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: "hairline",
    })));
  }, [projectId, epoch, project]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) void redoCanvas();
        else void undoCanvas();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        void redoCanvas();
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (!selectedNodeId) return;
        event.preventDefault();
        pushCanvasUndo();
        void patchProject((next) => {
          next.graph.nodes = next.graph.nodes.filter((item) => item.id !== selectedNodeId);
          next.graph.edges = next.graph.edges.filter((edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId);
          next.graphEpoch += 1;
        });
        setSelectedNodeId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedNodeId, undoCanvas, redoCanvas, patchProject, pushCanvasUndo, setSelectedNodeId]);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((current) => applyNodeChanges(changes, current));
  }, []);

  const onNodeDrag = useCallback((_: unknown, node: Node) => {
    const SNAP = 10;
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    for (const other of nodes) {
      if (other.id === node.id) continue;
      if (Math.abs(other.position.x - node.position.x) < SNAP) {
        lines.push({ x1: other.position.x, y1: -4000, x2: other.position.x, y2: 4000 });
      }
      if (Math.abs(other.position.y - node.position.y) < SNAP) {
        lines.push({ x1: -4000, y1: other.position.y, x2: 4000, y2: other.position.y });
      }
    }
    setGuides(lines);
  }, [nodes]);

  const onNodeDragStop = useCallback((_: unknown, node: Node) => {
    setGuides([]);
    void persistNodePositions([{ id: node.id, position: node.position }]);
  }, [persistNodePositions]);

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return;
    pushCanvasUndo();
    setEdges((current) => addEdge({ ...connection, type: "hairline" }, current));
    void patchProject((next) => {
      const id = `${connection.source}->${connection.target}`;
      if (!next.graph.edges.some((edge) => edge.id === id)) {
        next.graph.edges.push({ id, source: connection.source!, target: connection.target! });
      }
    });
  }, [patchProject, pushCanvasUndo]);

  const onConnectEnd: OnConnectEnd = useCallback((event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest(".react-flow__node")) return;
    const point = "clientX" in event ? { x: event.clientX, y: event.clientY } : null;
    if (!point || !pendingConnect.current?.nodeId) return;
    setMenu({
      x: point.x,
      y: point.y,
      create: true,
      flow: screenToFlowPosition(point),
      sourceId: pendingConnect.current?.nodeId || undefined,
    });
  }, [screenToFlowPosition]);

  const addNodeAt = useCallback((type: CanvasNodeType, position?: { x: number; y: number }, sourceId?: string) => {
    const id = crypto.randomUUID();
    let pos = position;
    if (!pos) {
      const viewport = getViewport();
      const center = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
      const offset = spawnOffset.current * 40;
      spawnOffset.current += 1;
      pos = { x: center.x - 140 + offset, y: center.y - 80 + offset };
      void viewport;
    }
    void addCanvasNode({
      id,
      type,
      position: pos,
      data: {
        label: type === "prompt" ? "提示词" : type === "material" ? "素材" : type === "storyboard" ? "分镜" : type === "still" ? "画面" : "镜头",
        prompt: "",
        aspectRatio: type === "still" ? undefined : project?.aspectRatio,
        status: "idle",
        duration: type === "shot" ? 5 : undefined,
      },
    });
    if (sourceId) {
      void patchProject((next) => {
        next.graph.edges.push({ id: `${sourceId}->${id}`, source: sourceId, target: id });
      });
    }
    setSelectedNodeId(id);
  }, [addCanvasNode, patchProject, project?.aspectRatio, setSelectedNodeId, getViewport, screenToFlowPosition]);

  const autoLayout = useCallback(() => {
    if (!project) return;
    const laid = autoLayoutGraph(project.graph.nodes, project.graph.edges);
    void patchProject((next) => {
      next.graph.nodes = laid;
      next.graphEpoch += 1;
    }, { undo: true });
  }, [project, patchProject]);

  const rfWrapper = useRef<HTMLDivElement>(null);

  if (!project) {
    return (
      <div className="grid h-full place-items-center">
        <button className="mj-cta" type="button" onClick={() => setRoute("home")}>回首页开始</button>
      </div>
    );
  }

  return (
    <div ref={rfWrapper} className="relative h-full min-h-0 bg-[#0C0C0D]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        onConnectStart={(_, params) => { pendingConnect.current = params; }}
        onConnectEnd={onConnectEnd}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={(_, node) => setSelectedNodeId(node.id)}
        onPaneClick={() => setSelectedNodeId(null)}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY, create: true, flow: screenToFlowPosition({ x: event.clientX, y: event.clientY }) });
        }}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          setSelectedNodeId(node.id);
          setMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
        }}
        panOnScroll={false}
        zoomOnScroll
        panOnDrag={handMode ? true : [1]}
        selectionOnDrag={!handMode}
        selectionMode={SelectionMode.Partial}
        snapToGrid={snapToGrid}
        snapGrid={[20, 20]}
        multiSelectionKeyCode={["Control", "Meta"]}
        onlyRenderVisibleElements
        proOptions={{ hideAttribution: true }}
        minZoom={0.1}
        maxZoom={2}
        deleteKeyCode={null}
        className={handMode ? "cursor-grab" : undefined}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(255,255,255,0.08)" />
        {minimapOpen && nodes.length ? (
          <MiniMap
            position="bottom-left"
            pannable
            zoomable
            maskColor="rgba(255,255,255,0.06)"
            nodeColor="rgba(255,255,255,0.35)"
            style={{ marginLeft: 92, marginBottom: 72, width: 176, height: 118 }}
          />
        ) : null}
        {guides.map((line, index) => (
          <svg key={index} className="pointer-events-none absolute inset-0 overflow-visible">
            <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          </svg>
        ))}
      </ReactFlow>
      {nodes.length === 0 ? <CanvasEmpty onAdd={(type) => addNodeAt(type)} /> : null}
      <CanvasToolRail onAdd={(type) => addNodeAt(type)} />
      <CanvasStatusBar onAutoLayout={autoLayout} />
      <LibraryDrawer onDropSubject={(subjectId) => {
        const id = crypto.randomUUID();
        const center = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
        void addCanvasNode({
          id,
          type: "still",
          position: { x: center.x - 140, y: center.y - 80 },
          data: {
            label: "画面",
            prompt: "",
            subjectIds: [subjectId],
            aspectRatio: "3:4",
            status: "idle",
          },
        });
        setSelectedNodeId(id);
      }} />
      <NodeGenerateCabin />
      {menu ? (
        <CanvasContextMenu
          x={menu.x}
          y={menu.y}
          nodeId={menu.nodeId}
          createTypes={menu.create ? ["prompt", "material", "storyboard", "still", "shot"] : undefined}
          onAdd={(type) => {
            addNodeAt(type, menu.flow, menu.sourceId);
          }}
          onClose={() => setMenu(null)}
        />
      ) : null}
    </div>
  );
}

export function InfiniteCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
