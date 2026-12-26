/** Original, public test media with simulated visible sparkles. No user media. */
const FIXTURES = {
  image: { path: '/resources/gemini-demo/sample-input.png', name: 'zubware-demo-image.png', type: 'image/png', bytes: 66293 },
  video: { path: '/resources/gemini-demo/sample-video-input.mp4', name: 'zubware-demo-video.mp4', type: 'video/mp4', bytes: 198518 },
} as const;

export async function fetchGeminiDemoFixture(kind: keyof typeof FIXTURES, signal?: AbortSignal): Promise<File> {
  const fixture = FIXTURES[kind];
  const response = await fetch(fixture.path, { signal, credentials: 'same-origin' });
  if (!response.ok) throw new Error('The public demo could not be loaded. Please try again or choose your own file.');
  const blob = await response.blob();
  if (blob.size !== fixture.bytes || (blob.type && blob.type !== fixture.type)) {
    throw new Error('The public demo did not load completely. Please try again or choose your own file.');
  }
  return new File([blob], fixture.name, { type: fixture.type });
}
