import { writeFile, mkdir, appendFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const LOG_DIR = join(__dirname, '../../logs');

let currentLogFile: string | null = null;

export async function initLogger(filename: string): Promise<void> {
  await mkdir(LOG_DIR, { recursive: true });
  currentLogFile = join(LOG_DIR, filename);
  // Clear/create the file fresh each run
  await writeFile(currentLogFile, `=== ${filename} | ${new Date().toISOString()} ===\n\n`, 'utf-8');
}

export async function log(section: string, message: string): Promise<void> {
  if (!currentLogFile) return;
  await appendFile(currentLogFile, `[${section}] ${message}\n`, 'utf-8');
}

export async function logGroup(section: string, title: string, lines: string[]): Promise<void> {
  if (!currentLogFile || lines.length === 0) return;
  const content = `[${section}] ${title}\n${lines.map(l => `  ${l}`).join('\n')}\n`;
  await appendFile(currentLogFile, content, 'utf-8');
}
