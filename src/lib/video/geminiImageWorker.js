import { removeSparkleAdaptive } from './geminiImageEngine.js';
import { encodeLosslessPng } from './geminiPng.js';

self.onmessage = async ({ data }) => {
  const { buffer, width, height, hint, lossy } = data;
  try {
    const pixels = new Uint8ClampedArray(buffer);
    const result = removeSparkleAdaptive(pixels, width, height, hint, lossy);
    let png = null;
    if (result.ok) {
      try { png = await encodeLosslessPng(pixels, width, height); }
      catch { /* Canvas export still works on unsupported browsers. */ }
    }
    if (png) self.postMessage({ result, png });
    else self.postMessage({ result, buffer }, [buffer]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Image processing failed.' });
  }
};
