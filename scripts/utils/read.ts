import { readFile } from "fs/promises"
import { join } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DATA_DIR = join(__dirname, '../../data');

export const loadJson = async <T extends unknown> (filename: string): Promise<T> => {
  return JSON.parse(
    await readFile(join(DATA_DIR, filename), 'utf-8')
  ) as T;
}
