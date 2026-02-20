import { createContext, useContext, useCallback, type ReactNode } from 'react';
import type { Edge, Node } from '@xyflow/react';
import type { VideoNodeData } from '../../types';

type StateContextType = {
  nodes: Node[];
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  edges: Edge[];
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  editingNodeId: string | null;
  setEditingNodeId: (id: string | null) => void;
  updateNodeData: (id: string, patch: Partial<VideoNodeData>) => void;
};

const StateContext = createContext<StateContextType | undefined>(undefined);

export function useStateContext(): StateContextType {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('useStateContext must be used inside <StateManager>');
  return ctx;
}

interface StateManagerProps {
  children: ReactNode;
  initialNodes: Node[];
  initialEdges: Edge[];
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  editingNodeId: string | null;
  setEditingNodeId: (id: string | null) => void;
}

export default function StateManager({
  children,
  initialNodes,
  initialEdges,
  setNodes,
  setEdges,
  editingNodeId,
  setEditingNodeId,
}: StateManagerProps) {
  const updateNodeData = useCallback(
    (id: string, patch: Partial<VideoNodeData>) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, ...patch } } : n,
        ),
      );
    },
    [setNodes],
  );

  return (
    <StateContext.Provider
      value={{
        nodes: initialNodes,
        setNodes,
        edges: initialEdges,
        setEdges,
        editingNodeId,
        setEditingNodeId,
        updateNodeData,
      }}
    >
      {children}
    </StateContext.Provider>
  );
}