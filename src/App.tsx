import { useState } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL, fetchFile } from '@ffmpeg/util';
import type { Node, Edge } from '@xyflow/react';
import { Toaster, toast } from 'react-hot-toast';
import Toolbar from './components/Tools/Toolbar';
import Export from './components/Tools/Export';
import NodeEditor from './components/Editor/NodeEditor';
import VideoEditor from './components/Editor/VideoEditor';
import StateManager from './components/Interaction/StateManager';
import type { VideoNodeData } from './types';

/* ── Traverse edges to produce an ordered clip list ── */
function getOrderedNodes(nodes: Node[], edges: Edge[]): Node[] {
  const videoNodes = nodes.filter(
    (n) => n.type === 'video' && (n.data as VideoNodeData)?.videoUrl,
  );
  if (videoNodes.length === 0) return [];

  const nodeMap = new Map(videoNodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, string>();
  const incoming = new Set<string>();

  edges.forEach((e) => {
    if (!outgoing.has(e.source)) outgoing.set(e.source, e.target);
    incoming.add(e.target);
  });

  const starts = videoNodes.filter((n) => !incoming.has(n.id));
  const visited = new Set<string>();
  const ordered: Node[] = [];

  const walk = (id: string) => {
    let cur: string | undefined = id;
    while (cur && !visited.has(cur)) {
      visited.add(cur);
      const node = nodeMap.get(cur);
      if (node) ordered.push(node);
      cur = outgoing.get(cur);
    }
  };

  if (starts.length > 0) {
    starts.forEach((n) => walk(n.id));
  }
  // Append any disconnected nodes
  videoNodes.forEach((n) => {
    if (!visited.has(n.id)) ordered.push(n);
  });

  return ordered;
}

/* ── Main App ── */
function App() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [ffmpeg] = useState(() => new FFmpeg());

  const loadFFmpeg = async () => {
    if (!ffmpeg.loaded) {
      await ffmpeg.load({
        coreURL: await toBlobURL('/ffmpeg-core.js', 'text/javascript'),
        wasmURL: await toBlobURL('/ffmpeg-core.wasm', 'application/wasm'),
      });
    }
  };

  /* ── Export pipeline ── */
  const exportVideo = async (resolution: string, format: string) => {
    const toastId = toast.loading('Cargando FFmpeg…');

    try {
      await loadFFmpeg();

      const orderedNodes = getOrderedNodes(nodes, edges);
      if (orderedNodes.length === 0) {
        toast.error('No hay clips para exportar', { id: toastId });
        return;
      }

      /* 1. Write every clip (+ optional audio) to FFmpeg's virtual FS */
      const inputPaths: string[] = [];
      const audioInputs: { clipIdx: number; fsPath: string; volume: number }[] = [];

      for (let i = 0; i < orderedNodes.length; i++) {
        toast.loading(`Cargando clip ${i + 1}/${orderedNodes.length}…`, { id: toastId });
        const d = orderedNodes[i].data as VideoNodeData;

        const vData = await fetchFile(d.videoUrl);
        const vPath = `input${i}.mp4`;
        await ffmpeg.writeFile(vPath, vData);
        inputPaths.push(vPath);

        if (d.audioUrl) {
          const aData = await fetchFile(d.audioUrl);
          const aPath = `audio${i}.mp3`;
          await ffmpeg.writeFile(aPath, aData);
          audioInputs.push({ clipIdx: i, fsPath: aPath, volume: d.audioVolume });
        }
      }

      toast.loading('Procesando video…', { id: toastId });

      /* 2. Build the ffmpeg command */
      const cmd: string[] = [];
      inputPaths.forEach((p) => cmd.push('-i', p));
      audioInputs.forEach((a) => cmd.push('-i', a.fsPath));

      /* 3. filter_complex: trim → animation → concat → scale */
      const filterParts: string[] = [];
      let concatIn = '';

      for (let i = 0; i < orderedNodes.length; i++) {
        const d = orderedNodes[i].data as VideoNodeData;
        const ts = d.trimStart ?? 0;
        const te = d.trimEnd ?? d.duration ?? 999;
        const len = te - ts;

        let vf = `[${i}:v]trim=start=${ts}:end=${te},setpts=PTS-STARTPTS`;

        if (d.animation === 'fade-in' || d.animation === 'fade-both')
          vf += ',fade=t=in:st=0:d=0.5';
        if (d.animation === 'fade-out' || d.animation === 'fade-both')
          vf += `,fade=t=out:st=${Math.max(0, len - 0.5)}:d=0.5`;

        vf += `[v${i}]`;
        filterParts.push(vf);
        concatIn += `[v${i}]`;
      }

      let scale = '1920:1080';
      switch (resolution) {
        case '8K':     scale = '7680:4320'; break;
        case '4K':     scale = '3840:2160'; break;
        case '2K':     scale = '2560:1440'; break;
        case 'FullHD': scale = '1920:1080'; break;
        case 'HD':     scale = '1280:720';  break;
      }

      filterParts.push(
        `${concatIn}concat=n=${orderedNodes.length}:v=1:a=0[vout]`,
      );
      filterParts.push(
        `[vout]scale=${scale}:force_original_aspect_ratio=decrease,pad=${scale}:(ow-iw)/2:(oh-ih)/2,format=yuv420p[final]`,
      );

      cmd.push('-filter_complex', filterParts.join(';'));
      cmd.push('-map', '[final]');

      if (format === 'webm') {
        cmd.push('-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0');
      } else {
        cmd.push('-c:v', 'libx264', '-preset', 'fast', '-crf', '23');
      }

      const outFile = `output.${format}`;
      cmd.push('-y', outFile);

      /* 4. Execute */
      await ffmpeg.exec(cmd);

      const raw = await ffmpeg.readFile(outFile);
      const bytes = raw instanceof Uint8Array ? raw : new TextEncoder().encode(raw);
      const blob = new Blob([new Uint8Array(bytes)], { type: `video/${format}` });
      const url = URL.createObjectURL(blob);

      toast.success('¡Video exportado!', { id: toastId });

      const a = document.createElement('a');
      a.href = url;
      a.download = `dead-line-${resolution}.${format}`;
      a.click();

      /* 5. Clean up FS */
      for (const p of inputPaths) await ffmpeg.deleteFile(p).catch(() => {});
      for (const a of audioInputs) await ffmpeg.deleteFile(a.fsPath).catch(() => {});
      await ffmpeg.deleteFile(outFile).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error('Error al exportar el video', { id: toastId });
    }
  };

  /* ── Render ── */
  return (
    <>
      <Toaster position="top-right" />
      <StateManager
        initialNodes={nodes}
        setNodes={setNodes}
        initialEdges={edges}
        setEdges={setEdges}
        editingNodeId={editingNodeId}
        setEditingNodeId={setEditingNodeId}
      >
        <div className="app-shell">
          <div className="top-bar">
            <Toolbar />
            <Export onExport={exportVideo} />
          </div>
          <NodeEditor />
          <VideoEditor />
        </div>
      </StateManager>
    </>
  );
}

export default App;