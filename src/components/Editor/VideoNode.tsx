import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { VideoNodeData } from '../../types';

type VideoNodeType = Node<VideoNodeData, 'video'>;

export default function VideoNode({ data }: NodeProps<VideoNodeType>) {
  const { label, videoUrl, trimStart, trimEnd, duration, animation, audioUrl } =
    data;

  const hasTrim = trimStart > 0 || (duration > 0 && trimEnd < duration);

  return (
    <div className="video-node">
      <Handle type="target" position={Position.Left} />

      <video src={videoUrl} muted preload="metadata" />

      <p className="video-node-label">{label}</p>

      <div className="video-node-badges">
        {hasTrim && <span className="badge">✂️</span>}
        {animation !== 'none' && <span className="badge">🎬</span>}
        {audioUrl && <span className="badge">🎵</span>}
      </div>

      <p className="video-node-hint">Doble clic para editar</p>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}