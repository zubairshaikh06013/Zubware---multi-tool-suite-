/** Decimal units match Android Chrome's download dialog (1 KB = 1,000 bytes).
 * Format the actual File/Blob size without changing its contents.
 */
export function formatGeminiFileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(2)} KB`;
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}
