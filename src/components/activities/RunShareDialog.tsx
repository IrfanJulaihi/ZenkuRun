import { useEffect, useState } from 'react';
import { Download, ImagePlus, Share2 } from 'lucide-react';
import type { Activity } from '../../types/activity';
import { WORKOUT_TYPES } from '../../utils/constants';
import { formatDistance, formatDuration, formatPace } from '../../utils/formatters';
import { Modal } from '../common/Modal';

async function renderRunCard(activity: Activity, photo: File | null): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Image rendering unavailable'));

  const accent = '#CCFF00';
  const ink = '#F5F7FA';
  const muted = '#A1A9B5';
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1080);
  gradient.addColorStop(0, '#202627');
  gradient.addColorStop(1, '#090B0E');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1080);
  if (photo) {
    const url = URL.createObjectURL(photo);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.max(1080 / image.naturalWidth, 380 / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 1080, 380);
      ctx.clip();
      ctx.drawImage(image, (1080 - width) / 2, (380 - height) / 2, width, height);
      ctx.restore();
      const fade = ctx.createLinearGradient(0, 0, 0, 380);
      fade.addColorStop(0, '#090B0E22');
      fade.addColorStop(1, '#15191D');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 1080, 380);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else {
    ctx.save();
    ctx.translate(780, 140);
    ctx.rotate(-0.42);
    ctx.strokeStyle = '#CCFF0026';
    ctx.lineWidth = 4;
    for (let lane = 0; lane < 4; lane++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 310 + lane * 38, 125 + lane * 38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1080, 12);

  const draw = (text: string, x: number, y: number, font: string, color: string, maxWidth = 928) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth);
  };

  const type = (WORKOUT_TYPES[activity.workoutType] ?? WORKOUT_TYPES.easy).label;
  draw('ZENKURUN', 76, 95, 'bold 34px system-ui', accent);
  draw(type, 76, 305, 'bold 72px system-ui', ink);
  const date = new Date(activity.date);
  if (Number.isFinite(date.getTime())) {
    draw(date.toLocaleDateString(undefined, { dateStyle: 'long' }), 79, 355, '30px system-ui', ink);
  }

  draw('DISTANCE', 79, 460, 'bold 28px system-ui', muted);
  draw(`${formatDistance(activity.distanceKm)} km`, 70, 625, 'bold 145px system-ui', accent);
  ctx.fillStyle = '#424A51';
  ctx.fillRect(76, 690, 928, 2);
  draw('AVERAGE PACE', 79, 768, 'bold 28px system-ui', muted);
  draw('TIME', 570, 768, 'bold 28px system-ui', muted);
  const pace = formatPace(activity.distanceKm, activity.durationSeconds);
  draw(pace === '--:--' ? '—' : `${pace} /km`, 76, 864, 'bold 70px system-ui', ink, 460);
  draw(formatDuration(activity.durationSeconds), 567, 864, 'bold 70px system-ui', ink, 437);
  ctx.fillStyle = '#424A51';
  ctx.fillRect(76, 944, 928, 2);
  draw('ENGINEERED BY RUNNERS', 76, 1009, 'bold 27px system-ui', muted);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png');
  });
}

export function RunShareDialog({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [card, setCard] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    setCard(null);
    setError('');
    void renderRunCard(activity, photo).then((blob) => {
      if (!active) return;
      const file = new File([blob], 'zenkurun-run.png', { type: 'image/png' });
      url = URL.createObjectURL(blob);
      setCard({ file, url });
    }).catch(() => {
      if (active) setError(photo
        ? 'Couldn’t open that photo. Try a JPG, PNG, or WebP.'
        : 'Couldn’t create your run card. Close this and try again.');
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [activity, photo]);

  const shareData = card ? { files: [card.file] } : null;
  const canShare = shareData && !!navigator.share && navigator.canShare?.(shareData);

  const share = async () => {
    if (!shareData || !canShare || sharing) return;
    setSharing(true);
    setError('');
    try {
      await navigator.share(shareData);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError('Sharing is unavailable right now. You can still download the image.');
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Share your run" maxWidth="max-w-md">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white focus-within:ring-2 focus-within:ring-[#CCFF00]">
          <ImagePlus aria-hidden="true" size={16} />
          {photo ? 'Replace photo' : 'Add photo'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) {
                setCard(null);
                setPhoto(file);
              }
              event.currentTarget.value = '';
            }}
          />
        </label>
        {photo && (
          <button type="button" onClick={() => { setCard(null); setPhoto(null); }} className="px-3 py-2 text-sm text-zinc-300 hover:text-white">
            Remove photo
          </button>
        )}
      </div>
      {card ? (
        <>
          <img src={card.url} width="1080" height="1080" alt="ZenKuRun card with your run distance, pace, and time" className="mx-auto h-auto max-h-[55dvh] w-auto max-w-full rounded-xl" />
          <div className="flex flex-wrap justify-end gap-2">
            <a href={card.url} download={card.file.name} className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-semibold text-white">
              <Download aria-hidden="true" size={16} /> Download PNG
            </a>
            {canShare && (
              <button type="button" disabled={sharing} onClick={share} className="inline-flex items-center gap-2 rounded-lg bg-[#CCFF00] px-3 py-2 text-sm font-bold text-black disabled:opacity-60">
                <Share2 aria-hidden="true" size={16} /> Share image
              </button>
            )}
          </div>
        </>
      ) : !error && <p role="status" className="text-sm text-zinc-400">Creating your run card…</p>}
      {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
    </Modal>
  );
}
