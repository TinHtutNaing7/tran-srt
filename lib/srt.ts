export interface SRTBlock {
  index: number;
  timestamp: string;
  text: string;
}

export function parseSRT(content: string): SRTBlock[] {
  const blocks: SRTBlock[] = [];
  // Normalize line endings and split into blocks
  const raw = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const parts = raw.split(/\n\s*\n/);

  for (const part of parts) {
    const lines = part.trim().split('\n');
    if (lines.length < 2) continue;
    const index = parseInt(lines[0].trim(), 10);
    if (isNaN(index)) continue;
    const timestamp = lines[1].trim();
    if (!timestamp.includes('-->')) continue;
    const text = lines.slice(2).join('\n').trim();
    if (!text) continue;
    blocks.push({ index, timestamp, text });
  }

  return blocks;
}

export function buildSRT(blocks: SRTBlock[]): string {
  return blocks
    .map(b => `${b.index}\n${b.timestamp}\n${b.text}`)
    .join('\n\n') + '\n';
}

export function chunkBlocks(blocks: SRTBlock[], size = 30): SRTBlock[][] {
  const chunks: SRTBlock[][] = [];
  for (let i = 0; i < blocks.length; i += size) {
    chunks.push(blocks.slice(i, i + size));
  }
  return chunks;
}
