import type { Command } from './Command.js';

export class HelpCommand implements Command {
  readonly name = 'help';
  readonly syntax = 'help';

  constructor(private readonly commandHelp: () => readonly string[]) {}

  execute(parameters: readonly string[]): string {
    if (parameters.length !== 0) {
      throw new Error('usage: help');
    }
    return [
      'SVG editor — Lab1 Phase 1',
      'Available now:',
      ...this.commandHelp(),
      'Preview: save drawing.svg, then open drawing.svg in a browser.',
      '实时看图：普通终端运行 npm start，或 npm run cli -- --preview。',
      '快捷键：↑/↓ 历史、Tab 补全命令；退出前请 save。',
      'Send EOF to exit (Ctrl+Z then Enter on Windows).',
    ].join('\n');
  }
}
