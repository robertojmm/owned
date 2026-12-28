import { type RefObject, useEffect, useEffectEvent, useState } from 'react';

import { type CameraProblem, getCameraProblem } from './camera-problem';
import { createDetector } from './create-detector';
import { type Reading, readBarcodes } from './read-barcodes';

const TIME_BETWEEN_READINGS_IN_MS = 150;
const ZOOM = 2;
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
};

interface CameraCapabilities extends MediaTrackCapabilities {
  focusMode?: string[];
  zoom?: { min: number; max: number };
}

export type ScannerStatus = 'starting' | 'scanning' | CameraProblem;

export function useScanner(
  video: RefObject<HTMLVideoElement | null>,
  onReading: (reading: Reading) => void,
) {
  const [status, setStatus] = useState<ScannerStatus>('starting');
  const [attempt, setAttempt] = useState(0);
  const notify = useEffectEvent(onReading);

  useEffect(() => {
    const abort = new AbortController();

    setStatus('starting');
    scan(video.current, abort.signal, {
      onStart: () => setStatus('scanning'),
      onReading: reading => notify(reading),
    }).catch(error => {
      if (!abort.signal.aborted) {
        console.error(error);
        setStatus(getCameraProblem(error));
      }
    });

    return () => abort.abort();
  }, [attempt]);

  return { status, retry: () => setAttempt(current => current + 1) };
}

interface ScanEvents {
  onStart: () => void;
  onReading: (reading: Reading) => void;
}

async function scan(
  video: HTMLVideoElement | null,
  signal: AbortSignal,
  { onStart, onReading }: ScanEvents,
): Promise<void> {
  if (!video || !navigator.mediaDevices) {
    throw new DOMException('There is no access to cameras', 'NotFoundError');
  }

  const stream = await navigator.mediaDevices.getUserMedia(CAMERA);

  try {
    await sharpen(stream.getVideoTracks()[0]);
    const detector = await createDetector();

    if (signal.aborted) {
      return;
    }

    video.srcObject = stream;
    await video.play();
    onStart();

    while (!signal.aborted) {
      if (!stream.active) {
        throw new Error('The camera has stopped');
      }

      const barcodes = await detector.detect(video);

      if (!signal.aborted) {
        onReading(readBarcodes(barcodes));
      }

      await new Promise(resolve => setTimeout(resolve, TIME_BETWEEN_READINGS_IN_MS));
    }
  } finally {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
}

async function sharpen(track: MediaStreamTrack | undefined): Promise<void> {
  const capabilities = track?.getCapabilities?.() as CameraCapabilities | undefined;

  if (!track || !capabilities) {
    return;
  }

  const settings: Record<string, unknown> = {};

  if (capabilities.focusMode?.includes('continuous')) {
    settings.focusMode = 'continuous';
  }
  if (capabilities.zoom && capabilities.zoom.max > 1) {
    settings.zoom = Math.max(capabilities.zoom.min, Math.min(ZOOM, capabilities.zoom.max));
  }
  if (Object.keys(settings).length === 0) {
    return;
  }

  try {
    await track.applyConstraints({ advanced: [settings as MediaTrackConstraintSet] });
  } catch (error) {
    console.warn(error);
  }
}
