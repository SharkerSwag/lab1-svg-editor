import type { Command } from '../commands/Command.js';

/** The only location that dispatches by command name. */
export class CommandRegistry {
  private commands = new Map<string, Command>();

  constructor(commands: readonly Command[] = []) {
    this.register(commands);
  }

  /** Publish a batch only after every name has been checked. */
  register(commands: readonly Command[]): void {
    const next = new Map(this.commands);
    for (const command of commands) {
      if (next.has(command.name)) {
        throw new Error(`duplicate registration: commands/${command.name}`);
      }
      next.set(command.name, command);
    }
    this.commands = next;
  }

  get helpLines(): readonly string[] {
    return [...this.commands.values()].flatMap(({ syntax, helpDetails = [] }) => [
      `  ${syntax}`,
      ...helpDetails.map((detail) => `    ${detail}`),
    ]);
  }

  execute(name: string, parameters: readonly string[]): string {
    const command = this.commands.get(name);
    if (command === undefined) {
      throw new Error(`unknown command: ${name}`);
    }
    return command.execute(parameters);
  }

  complete(line: string): string[] {
    if (/\s/u.test(line)) { return []; }
    return [...this.commands.keys()].filter((name) => name.startsWith(line)).sort();
  }
}
