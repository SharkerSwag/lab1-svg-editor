import { CliShapeInput } from './CliShapeInput.js';
import { NamedRegistry } from './NamedRegistry.js';
import type { Shape } from './Shape.js';
import type { ShapeProvider } from './ShapeProvider.js';
import { SvgShapeInput } from './SvgShapeInput.js';

export class ShapeFactory {
  constructor(
    providers: readonly ShapeProvider[] = [],
    private readonly contributions = new NamedRegistry<ShapeProvider>('shapes'),
  ) {
    this.register(providers);
  }

  register(providers: readonly ShapeProvider[]): void {
    this.contributions.register(providers);
  }

  get syntaxes(): readonly string[] { return this.contributions.values.map((provider) => provider.syntax); }

  supportsMarker(kind: string): boolean {
    return this.contributions.get(kind)?.svgTag !== undefined;
  }

  create(type: string, id: string, parameters: readonly string[]): Shape {
    const provider = this.provider(type);
    return this.checkShape(provider, id, provider.create(id, new CliShapeInput(parameters)));
  }

  fromSvg(
    type: string,
    tag: string,
    id: string,
    attributes: ReadonlyMap<string, string>,
    text: string,
    children: readonly Shape[],
  ): Shape {
    const provider = this.provider(type);
    if ((provider.svgTag ?? provider.name) !== tag) {
      throw new Error(`invalid SVG tag for shape type: ${type} (expected <${provider.svgTag ?? provider.name}>)`);
    }
    const input = new SvgShapeInput(attributes, text);
    let shape = this.checkShape(provider, id, provider.read === undefined
      ? provider.create(id, input)
      : provider.read(id, input, children));
    if (provider.read === undefined && children.length > 0) {
      const group = shape.asGroup();
      for (const child of children) { group.insert(child); }
    }
    for (const name of ['fill', 'stroke', 'stroke-width']) {
      const value = attributes.get(name);
      if (value !== undefined) { shape = shape.withAttribute(name, name === 'stroke-width' ? value.trim().replace(/px$/u, '') : value); }
    }
    return shape;
  }

  private provider(type: string): ShapeProvider {
    const provider = this.contributions.get(type);
    if (provider === undefined) { throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`); }
    return provider;
  }

  private checkShape(provider: ShapeProvider, id: string, shape: Shape): Shape {
    if (shape.id !== id || shape.kind !== provider.name || shape.tag !== (provider.svgTag ?? provider.name)) {
      throw new Error(`invalid result from shape provider: ${provider.name}`);
    }
    return shape;
  }
}
