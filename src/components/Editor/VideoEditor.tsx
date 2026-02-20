import { useRef, useState, useEffect, useCallback } from 'react';
import { useStateContext } from '../Interaction/StateManager';
import type { VideoNodeData, AnimationType } from '../../types';

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export default function VideoEditor() {
  const { nodes, editingNodeId, setEditingNodeId, updateNodeData } =
    useStateContext();

  const node = nodes.find((n) => n.id === editingNodeId);
  const data = node?.data as VideoNodeData | undefined;

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [animation, setAnimation] = useState<AnimationType>('none');
  const [audioUrl, setAudioUrl] = useState<string | undefined>();
  const [audioLabel, setAudioLabel] = useState<string | undefined>();
  const [audioVolume, setAudioVolume] = useState(1);

  /* Sync local state when a different node opens */
  useEffect(() => {
    if (data) {
      setTrimStart(data.trimStart);
      setTrimEnd(data.trimEnd);
      setAnimation(data.animation);
      setAudioUrl(data.audioUrl);
      setAudioLabel(data.audioLabel);
      setAudioVolume(data.audioVolume);
      setCurrentTime(data.trimStart);
      setIsPlaying(false);
    }
  }, [editingNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Keep playback within trim bounds */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (video.currentTime >= trimEnd) {
        video.pause();
        video.currentTime = trimStart;
        setIsPlaying(false);
      }
    };
    video.addEventListener('timeupdate', onTimeUpdate);
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [trimStart, trimEnd]);

  /* Jump to trimStart when handle changes */
  useEffect(() => {
    const video = videoRef.current;
    if (video && !isPlaying) video.currentTime = trimStart;
  }, [trimStart]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
    } else {
      if (video.currentTime >= trimEnd || video.currentTime < trimStart)
        video.currentTime = trimStart;
      video.play();
    }
    setIsPlaying((p) => !p);
  }, [isPlaying, trimStart, trimEnd]);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioUrl(URL.createObjectURL(file));
    setAudioLabel(file.name);
  };

  const removeAudio = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(undefined);
    setAudioLabel(undefined);
  };

  const handleSave = () => {
    if (!editingNodeId) return;
    updateNodeData(editingNodeId, {
      trimStart,
      trimEnd,
      animation,
      audioUrl,
      audioLabel,
      audioVolume,
    });
    setEditingNodeId(null);
  };

  const handleClose = () => setEditingNodeId(null);

  if (!editingNodeId || !data) return null;

  const duration = data.duration || 1;

  return (
    <div className="video-editor-overlay" onClick={handleClose}>
      <div className="video-editor" onClick={(e) => e.stopPropagation()}>
        {/* ─── Header ─── */}
        <div className="video-editor-header">
          <span className="video-editor-title">{data.label}</span>
          <button className="video-editor-close" onClick={handleClose}>
            ✕
          </button>
        </div>

        {/* ─── Preview ─── */}
        <div className="video-editor-preview">
          <video ref={videoRef} src={data.videoUrl} muted onClick={togglePlay} />
          <div className="video-editor-playback">
            <button onClick={togglePlay}>{isPlaying ? '⏸' : '▶'}</button>
            <span>
              {formatTime(currentTime)} / {formatTime(trimEnd - trimStart)}
            </span>
          </div>
        </div>

        {/* ─── Trim ─── */}
        <div className="video-editor-section">
          <h3>✂️ Recorte</h3>
          <div className="trim-slider">
            <div className="trim-track" />
            <div
              className="trim-highlight"
              style={{
                left: `${(trimStart / duration) * 100}%`,
                width: `${((trimEnd - trimStart) / duration) * 100}%`,
              }}
            />
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={trimStart}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (v < trimEnd - 0.1) setTrimStart(v);
              }}
            />
            <input
              type="range"
              min={0}
              max={duration}
              step={0.1}
              value={trimEnd}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (v > trimStart + 0.1) setTrimEnd(v);
              }}
            />
          </div>
          <div className="trim-labels">
            <span>{formatTime(trimStart)}</span>
            <span>{formatTime(trimEnd)}</span>
          </div>
        </div>

        {/* ─── Animation ─── */}
        <div className="video-editor-section">
          <h3>🎬 Animación</h3>
          <select
            value={animation}
            onChange={(e) => setAnimation(e.target.value as AnimationType)}
          >
            <option value="none">Sin animación</option>
            <option value="fade-in">Fade In</option>
            <option value="fade-out">Fade Out</option>
            <option value="fade-both">Fade In + Out</option>
          </select>
        </div>

        {/* ─── Audio ─── */}
        <div className="video-editor-section">
          <h3>🎵 Pista de Audio</h3>
          {audioUrl ? (
            <div className="audio-track">
              <span className="audio-label">{audioLabel}</span>
              <button className="audio-remove" onClick={removeAudio}>
                ✕
              </button>
              <div className="audio-volume">
                <label>Volumen</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                />
                <span>{Math.round(audioVolume * 100)}%</span>
              </div>
            </div>
          ) : (
            <label className="audio-upload-btn">
              + Agregar pista
              <input
                type="file"
                accept="audio/*"
                onChange={handleAudioUpload}
                hidden
              />
            </label>
          )}
        </div>

        {/* ─── Actions ─── */}
        <div className="video-editor-actions">
          <button className="btn-secondary" onClick={handleClose}>
            Cancelar
          </button>
          <button className="btn-primary" onClick={handleSave}>
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  );
}
