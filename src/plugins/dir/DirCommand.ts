import type { Command } from '../../commands/Command.js';
import type { DirectoryAccess, DirectoryEntry } from './DirectoryAccess.js';

export class DirCommand implements Command {
  readonly name = 'dir';
  readonly syntax = 'dir';

  constructor(private readonly access: DirectoryAccess) {}

  execute(parameters: readonly string[]): string {
    if (parameters.length !== 0) { throw new Error('usage: dir'); }
    const path = this.access.cwd();
    let entries: readonly DirectoryEntry[];
    try { entries = this.access.entries(path); }
    catch { throw new Error(`cannot read directory: ${path}`); }
    const directories: string[] = [];
    const files: string[] = [];
    for (const entry of entries) {
      if (entry.name === '.' || entry.name === '..') { continue; }
      (entry.directory ? directories : files).push(entry.name);
    }
    if (directories.length === 0 && files.length === 0) { return '(empty directory)'; }
    return [
      ...directories.sort().map((name) => `[DIR]  ${name}`),
      ...files.sort().map((name) => `[FILE]  ${name}`),
    ].join('\n');
  }
}
