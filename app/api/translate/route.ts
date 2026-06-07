import { NextRequest, NextResponse } from 'next/server';
import { parseSRT, buildSRT, chunkBlocks, SRTBlock } from '@/lib/srt';

export const maxDuration = 60;

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

async function translateChunkGemini(
  blocks: SRTBlock[],
  apiKey: string,
  sourceLang: string
): Promise<SRTBlock[]> {
  const numbered = blocks
    .map(b => `[${b.index}]\n${b.text}`)
    .join('\n\n');

  const prompt = `You are a professional subtitle translator. Translate the following ${sourceLang !== 'auto' ? sourceLang : 'foreign language'} subtitles into natural, native-sounding Myanmar (Burmese) language.

Rules:
- Preserve the exact [index] markers before each subtitle block
- Keep the same number of subtitle entries
- Translate naturally and colloquially — sound like a native Myanmar speaker
- Keep proper nouns (names, places) as they are in transliteration if needed
- Do NOT add any explanation, only output the translated subtitles
- Each block must stay on its own line(s) with the [index] prefix

Input subtitles:
${numbered}

Output (Myanmar translation only):`;

  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 4096 },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`Gemini API error ${res.status}: ${JSON.stringify(err)}`);
  }

  const data = await res.json();
  const output: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return parseTranslatedOutput(output, blocks);
}

async function translateChunkOpenAI(
  blocks: SRTBlock[],
  apiKey: string,
  sourceLang: string
): Promise<SRTBlock[]> {
  const numbered = blocks
    .map(b => `[${b.index}]\n${b.text}`)
    .join('\n\n');

  const res = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content: `You are a professional subtitle translator specializing in Myanmar (Burmese) language. Translate subtitles into natural, native-sounding Myanmar. Preserve [index] markers exactly. Output translated subtitles only, no explanations.`,
        },
        {
          role: 'user',
          content: `Translate these ${sourceLang !== 'auto' ? sourceLang : ''} subtitles to Myanmar (Burmese):\n\n${numbered}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`OpenAI API error ${res.status}: ${JSON.stringify(err)}`);
  }

  const data = await res.json();
  const output: string = data?.choices?.[0]?.message?.content ?? '';
  return parseTranslatedOutput(output, blocks);
}

function parseTranslatedOutput(output: string, original: SRTBlock[]): SRTBlock[] {
  const result: SRTBlock[] = [];
  const lines = output.split('\n');
  let currentIndex: number | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    if (currentIndex !== null && currentLines.length > 0) {
      const orig = original.find(b => b.index === currentIndex);
      if (orig) {
        result.push({
          ...orig,
          text: currentLines.join('\n').trim(),
        });
      }
    }
  };

  for (const line of lines) {
    const match = line.match(/^\[(\d+)\]/);
    if (match) {
      flush();
      currentIndex = parseInt(match[1], 10);
      const rest = line.replace(/^\[\d+\]\s*/, '').trim();
      currentLines = rest ? [rest] : [];
    } else if (currentIndex !== null) {
      currentLines.push(line);
    }
  }
  flush();

  // fallback: if parsing failed, return originals with placeholder
  if (result.length === 0) {
    return original.map(b => ({ ...b, text: b.text }));
  }

  // ensure all original indices are covered
  for (const orig of original) {
    if (!result.find(r => r.index === orig.index)) {
      result.push(orig);
    }
  }

  return result.sort((a, b) => a.index - b.index);
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const apiKey = formData.get('apiKey') as string;
    const provider = (formData.get('provider') as string) || 'gemini';
    const sourceLang = (formData.get('sourceLang') as string) || 'auto';

    if (!file) return NextResponse.json({ error: 'No SRT file provided' }, { status: 400 });
    if (!apiKey) return NextResponse.json({ error: 'API key is required' }, { status: 400 });

    const content = await file.text();
    const blocks = parseSRT(content);

    if (blocks.length === 0) {
      return NextResponse.json({ error: 'No valid SRT blocks found in file' }, { status: 400 });
    }

    const chunks = chunkBlocks(blocks, 30);
    const translated: SRTBlock[] = [];

    for (const chunk of chunks) {
      const result =
        provider === 'openai'
          ? await translateChunkOpenAI(chunk, apiKey, sourceLang)
          : await translateChunkGemini(chunk, apiKey, sourceLang);
      translated.push(...result);
    }

    translated.sort((a, b) => a.index - b.index);
    const srtOutput = buildSRT(translated);

    return NextResponse.json({
      success: true,
      srt: srtOutput,
      blockCount: translated.length,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
