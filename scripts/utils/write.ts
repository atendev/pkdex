import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DATA_DIR = join(__dirname, '../../data');

export async function writeDataFile(fileName: string, data: unknown): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const path = join(DATA_DIR, fileName);
  await writeFile(path, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`    → wrote ${fileName}  (${Object.keys(data as Record<string, unknown>).length} entries)`);
}
