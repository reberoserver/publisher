import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const execFile = promisify(execFileCallback);
const WIDTH = 1200;
const HEIGHT = 1500;

export function wrapLinkedInHeadline(raw: string, maxChars = 25, maxLines = 3): string {
  const words = (raw || '').replace(/\\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines.join('\\n');

  const visible = lines.slice(0, maxLines);
  let last = visible[maxLines - 1] || '';
  const remaining = lines.slice(maxLines - 1).join(' ');
  const maxLastChars = Math.max(8, maxChars - 1);
  last = remaining.length > maxLastChars
    ? `${remaining.slice(0, maxLastChars - 1).trimEnd()}…`
    : remaining;
  visible[maxLines - 1] = last;
  return visible.join('\\n');
}

export async function renderLinkedInHeadlineImage(
  image: Buffer,
  headline: string,
  options: { convertPath?: string } = {},
): Promise<Buffer> {
  if (!Buffer.isBuffer(image) || image.length < 16) {
    throw new Error('Featured image is empty or invalid.');
  }
  const headlineText = wrapLinkedInHeadline(headline);
  if (!headlineText) throw new Error('A headline is required for the branded image.');

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'newsplus-linkedin-'));
  const inputPath = path.join(tempDir, 'featured-source');
  const outputPath = path.join(tempDir, 'newsplus-linkedin.jpg');
  const convertPath = options.convertPath || process.env.IMAGEMAGICK_CONVERT_PATH || '/bin/convert';

  try {
    await fs.writeFile(inputPath, image, { mode: 0o600 });
    await execFile(convertPath, [
      inputPath,
      '-auto-orient',
      '-strip',
      '-resize', `${WIDTH}x${HEIGHT}^`,
      '-gravity', 'center',
      '-extent', `${WIDTH}x${HEIGHT}`,
      '-fill', 'rgba(0,0,0,0.76)',
      '-draw', 'rectangle 0,870 1200,1500',
      '-fill', '#D62828',
      '-draw', 'roundrectangle 70,70 270,145 18,18',
      '-font', 'DejaVu-Sans-Bold',
      '-fill', '#FFFFFF',
      '-pointsize', '38',
      '-gravity', 'northwest',
      '-annotate', '+96+87', 'NEWS+',
      '-fill', '#F9C846',
      '-draw', 'rectangle 80,930 190,944',
      '-font', 'DejaVu-Sans-Bold',
      '-fill', '#FFFFFF',
      '-pointsize', '68',
      '-gravity', 'southwest',
      '-interline-spacing', '10',
      '-annotate', '+80+170', headlineText,
      '-quality', '90',
      '-sampling-factor', '4:2:0',
      outputPath,
    ], { timeout: 20_000, maxBuffer: 2 * 1024 * 1024 });
    const rendered = await fs.readFile(outputPath);
    if (rendered.length < 1024 || rendered[0] !== 0xff || rendered[1] !== 0xd8) {
      throw new Error('ImageMagick did not produce a valid JPEG.');
    }
    return rendered;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
