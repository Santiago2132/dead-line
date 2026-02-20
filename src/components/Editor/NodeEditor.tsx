import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Connection,
  type NodeChange,
  type EdgeChange,
  type NodeTypes,
  type Node as FlowNode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import VideoNode from './VideoNode';
import { useStateContext } from '../Interaction/StateManager';

const nodeTypes: NodeTypes = { video: VideoNode };

const defaultEdgeOptions = {
  type: 'smoothstep' as const,
  animated: true,
  style: { stroke: '#0071e3', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#0071e3' },
};

export default function NodeEditor() {
  const { nodes, setNodes, edges, setEdges, setEditingNodeId } =
    useStateContext();

  const onNodesChange = (changes: NodeChange[]) =>
    setNodes((nds) => applyNodeChanges(changes, nds));

  const onEdgesChange = (changes: EdgeChange[]) =>
    setEdges((eds) => applyEdgeChanges(changes, eds));

  const onConnect = (connection: Connection) =>
    setEdges((eds) => addEdge(connection, eds));

  const onNodeDoubleClick = (_event: React.MouseEvent, node: FlowNode) =>
    setEditingNodeId(node.id);

  return (
    <div className="editor-container">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDoubleClick={onNodeDoubleClick}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}