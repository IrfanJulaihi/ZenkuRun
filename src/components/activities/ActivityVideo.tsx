import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { parseActivityVideo } from '../../utils/activityVideo';

interface ActivityVideoProps {
  url: string;
  initiallyShowPlayer?: boolean;
  autoPlay?: boolean;
  onEnded?: () => void;
}

export function ActivityVideo({ url, initiallyShowPlayer = false, autoPlay, onEnded }: ActivityVideoProps) {
  const [showPlayer, setShowPlayer] = useState(initiallyShowPlayer);
  const [playbackError, setPlaybackError] = useState(false);
  const playerRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const player = playerRef.current;
    if (!player || autoPlay === undefined) return;
    if (autoPlay) void player.play().catch(() => {});
    else player.pause();
  }, [autoPlay, showPlayer]);

  const video = parseActivityVideo(url);
  if (!video) return null;

  return (
    <section aria-label="Run video" className="mb-3 space-y-2 rounded-xl border border-zinc-800 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {video.kind !== 'link' && (
          <button type="button" aria-expanded={showPlayer} onClick={() => setShowPlayer(!showPlayer)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#CCFF00]">
            <Play aria-hidden="true" className="h-4 w-4" />
            {showPlayer ? 'Hide run video' : 'Watch run video'}
          </button>
        )}
        <a href={video.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white">
          Open video <ExternalLink aria-hidden="true" className="h-3 w-3" />
        </a>
      </div>
      {showPlayer && video.kind === 'embed' && (
        <iframe src={video.source} title="Run video player" allow="fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video min-h-[200px] w-full rounded-lg bg-black" />
      )}
      {showPlayer && video.kind === 'file' && (
        <video ref={playerRef} src={video.source} aria-label="Run video player" controls playsInline preload="metadata"
          onEnded={onEnded} onError={() => setPlaybackError(true)} className="aspect-video w-full rounded-lg bg-black" />
      )}
      {showPlayer && playbackError && <p role="status" className="text-xs text-zinc-400">This video couldn’t play here. Try Open video.</p>}
    </section>
  );
}
