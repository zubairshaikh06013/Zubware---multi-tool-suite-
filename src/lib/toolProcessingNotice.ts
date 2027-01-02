import { NETWORK_DEPENDENT_TOOL_IDS } from './paths';

export function toolProcessingNotice(id: string): string {
  if (id === 'poshan-calculator') return 'The public WHO reference tables are downloaded to your browser; the calculation runs there. No child identifiers or measurements are uploaded or saved by the calculator, and the page analytics tag is not loaded on this route.';
  if (id === 'wedding-invitation-maker') return 'Editing and downloads run in your browser. Saving a draft stores it in this browser. Publishing a guest link sends the invitation details and compressed photos and custom artwork to Cloudflare; anyone with that link can view them. Published invitations expire automatically, and you can unpublish using your private edit key.';
  if (id === 'background-remover') return 'Quick and Private modes process your photo on your device. Smart AI sends the selected photo to Cloudflare only after you consent and start. Online availability and limits apply.';
  if (id === 'subtitle-generator') return 'Video playback, manual captions and exports stay in your browser. Optional microphone dictation may send audio to your browser provider for speech recognition.';
  if (NETWORK_DEPENDENT_TOOL_IDS.has(id)) return 'This tool sends requests from your browser to the external service or address you choose. Check the destination before including private information.';
  return 'This tool processes your inputs in your browser rather than uploading them for processing. The website may still load libraries, fonts and measurement services.';
}
