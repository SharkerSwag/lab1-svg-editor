export interface DirectoryEntry {
  readonly name: string;
  readonly directory: boolean;
}

export interface DirectoryAccess {
  cwd(): string;
  entries(path: string): readonly DirectoryEntry[];
}
