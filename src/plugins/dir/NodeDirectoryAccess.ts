import { readdirSync } from 'node:fs';
import type { DirectoryAccess, DirectoryEntry } from './DirectoryAccess.js';

export class NodeDirectoryAccess implements DirectoryAccess {
  cwd(): string { return process.cwd(); }

  entries(path: string): readonly DirectoryEntry[] {
    return readdirSync(path, { withFileTypes: true }).map((entry) => ({
      name: entry.name,
      directory: entry.isDirectory(),
    }));
  }
}
