import type { Command } from '../commands/Command.js';
import { NamedRegistry } from '../model/NamedRegistry.js';

/** The only location that dispatches by command name. */
export class CommandRegistry {
  constructor(
    commands: readonly Command[] = [],
    private readonly contributions = new NamedRegistry<Command>('commands'),
  ) {
    this.register(commands);
  }

  /** Publish a batch only after every name has been checked. */
  register(commands: readonly Command[]): void {
    this.contributions.register(commands);
  }

  get helpLines(): readonly string[] {
    return this.contributions.values.flatMap(({ syntax, helpDetails = [] }) => [
      `  ${syntax}`,
      ...helpDetails.map((detail) => `    ${detail}`),
    ]);
  }

  execute(name: string, parameters: readonly string[]): string {
    const command = this.contributions.get(name);
    if (command === undefined) {
      throw new Error(`unknown command: ${name}`);
    }
    return command.execute(parameters);
  }

  complete(line: string): string[] {
    if (/\s/u.test(line)) { return []; }
    return this.contributions.names.filter((name) => name.startsWith(line)).sort();
  }
}
