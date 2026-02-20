export type AnimationType = 'none' | 'fade-in' | 'fade-out' | 'fade-both';

export type VideoNodeData = {
  label: string;
  videoUrl: string;
  trimStart: number;
  trimEnd: number;
  duration: number;
  audioUrl?: string;
  audioLabel?: string;
  audioVolume: number;
  animation: AnimationType;
};
