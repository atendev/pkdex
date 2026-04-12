import { writeFile, mkdir, appendFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const LOG_DIR = join(__dirname, '../../logs');

let currentLogFile: string | null = null;

function timestamp(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 23);
}

export async function initLogger(filename: string): Promise<void> {
  await mkdir(LOG_DIR, { recursive: true });
  currentLogFile = join(LOG_DIR, filename);
  await writeFile(currentLogFile, `=== ${filename} | ${new Date().toISOString()} ===\n\n`, 'utf-8');
}

// Writes to log file only — for noisy detail not needed in CI output
export async function log(section: string, message: string): Promise<void> {
  if (!currentLogFile) return;
  await appendFile(currentLogFile, `[${timestamp()}] [${section}] ${message}\n`, 'utf-8');
}

export async function logGroup(section: string, title: string, lines: string[]): Promise<void> {
  if (!currentLogFile || lines.length === 0) return;
  const content = `[${timestamp()}] [${section}] ${title}\n${lines.map(l => `  ${l}`).join('\n')}\n`;
  await appendFile(currentLogFile, content, 'utf-8');
}

// Writes to both stdout and log file — for CI-visible output
// Console output is clean (no prefix). Log file gets full timestamp + section.
export async function info(section: string, message: string): Promise<void> {
  console.log(message);
  if (currentLogFile) await appendFile(currentLogFile, `[${timestamp()}] [${section}] ${message}\n`, 'utf-8');
}

export async function warn(section: string, message: string): Promise<void> {
  console.warn(`⚠  ${message}`);
  if (currentLogFile) await appendFile(currentLogFile, `[${timestamp()}] [WARN] [${section}] ${message}\n`, 'utf-8');
}
