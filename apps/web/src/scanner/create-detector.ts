import type { BarcodeDetector as Detector } from 'barcode-detector/ponyfill';

const FORMAT = 'ean_13';

type DetectorClass = typeof Detector;

export async function createDetector(): Promise<Detector> {
  const native = (globalThis as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  const isSupported = (await native?.getSupportedFormats())?.includes(FORMAT);
  const DetectorClass = native && isSupported ? native : await loadPonyfill();

  return new DetectorClass({ formats: [FORMAT] });
}

async function loadPonyfill(): Promise<DetectorClass> {
  const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);

  await prepareZXingModule({
    overrides: { locateFile: () => wasmUrl },
    fireImmediately: true,
  });

  return BarcodeDetector;
}
