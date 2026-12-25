import { removeSparkleAdaptive } from './geminiImageEngine.js';

self.onmessage = ({ data }) => {
  const { buffer, width, height, hint, lossy } = data;
  try {
    const pixels = new Uint8ClampedArray(buffer);
    const result = removeSparkleAdaptive(pixels, width, height, hint, lossy);
    self.postMessage({ result, buffer }, [buffer]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Image processing failed.' });
  }
};
