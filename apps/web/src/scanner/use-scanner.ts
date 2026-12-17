import { type RefObject, useEffect, useEffectEvent, useState } from 'react';

import { type CameraProblem, getCameraProblem } from './camera-problem';
import { createDetector } from './create-detector';
import { type Reading, readBarcodes } from './read-barcodes';

const TIME_BETWEEN_READINGS_IN_MS = 150;
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
};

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
