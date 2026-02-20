import { toast } from 'react-hot-toast';
import { useStateContext } from '../Interaction/StateManager';

export default function Toolbar() {
  const { setNodes } = useStateContext();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      const url = URL.createObjectURL(file);

      // Detect video duration before creating the node
      const duration = await new Promise<number>((resolve) => {
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.src = url;
        v.onloadedmetadata = () => resolve(v.duration);
        v.onerror = () => resolve(0);
      });

      const newNode = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'video',
        position: { x: Math.random() * 400, y: Math.random() * 300 },
        data: {
          label: file.name,
          videoUrl: url,
          trimStart: 0,
          trimEnd: duration,
          duration,
          audioVolume: 1,
          animation: 'none',
        },
      };

      setNodes((nds) => nds.concat(newNode));
      toast.success(`Video agregado: ${file.name}`);
    }

    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <label htmlFor="video-upload">+ Agregar video</label>
      <input
        id="video-upload"
        type="file"
        accept="video/*"
        multiple
        onChange={handleFileChange}
      />
    </div>
  );
}