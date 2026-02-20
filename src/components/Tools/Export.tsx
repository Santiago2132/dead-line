import { useState } from 'react';

interface ExportProps {
  onExport: (resolution: string, format: string) => void;
}

export default function Export({ onExport }: ExportProps) {
  const [resolution, setResolution] = useState('FullHD');
  const [format, setFormat] = useState('mp4');

  return (
    <div className="export-tool">
      <select value={resolution} onChange={(e) => setResolution(e.target.value)}>
        <option value="8K">8K — 7680×4320</option>
        <option value="4K">4K — 3840×2160</option>
        <option value="2K">2K — 2560×1440</option>
        <option value="FullHD">Full HD — 1920×1080</option>
        <option value="HD">HD — 1280×720</option>
      </select>

      <select value={format} onChange={(e) => setFormat(e.target.value)}>
        <option value="mp4">MP4</option>
        <option value="webm">WebM</option>
      </select>

      <button
        className="btn-primary"
        onClick={() => onExport(resolution, format)}
      >
        Exportar
      </button>
    </div>
  );
}
