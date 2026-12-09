export type Category = 'shapes' | 'commands' | 'decorators' | 'attributes';
export type Contributions = Readonly<Record<Category, readonly string[]>>;

export class PluginManifest {
  static readonly categories = ['shapes', 'commands', 'decorators', 'attributes'] as const;

  static parse(source: unknown, module: string): { name: string; declared: Contributions } {
    if (source === null || typeof source !== 'object') { throw new Error('invalid plugin manifest'); }
    const name = 'name' in source && typeof source.name === 'string' ? source.name : module;
    const contributes = 'contributes' in source ? source.contributes : {};
    if (contributes === null || typeof contributes !== 'object' || Array.isArray(contributes)) {
      throw new Error('invalid plugin manifest');
    }
    if (Object.keys(contributes).some((key) => !PluginManifest.categories.some((category) => category === key))) {
      throw new Error('invalid plugin manifest category');
    }
    const nameList = (key: Category): readonly string[] => {
      const entry = Object.getOwnPropertyDescriptor(contributes, key);
      const names: unknown = entry === undefined ? [] : entry.value;
      if (!Array.isArray(names) || !names.every((entry: unknown) => typeof entry === 'string' && entry.trim() !== '')) {
        throw new Error(`invalid plugin manifest category: ${key}`);
      }
      return [...new Set<string>(names)].sort();
    };
    return {
      name,
      declared: {
        shapes: nameList('shapes'),
        commands: nameList('commands'),
        decorators: nameList('decorators'),
        attributes: nameList('attributes'),
      },
    };
  }

  static describe(contributions: Contributions): string {
    return PluginManifest.categories.map((category) => `${category}=[${contributions[category].join(', ')}]`).join('; ');
  }
}
