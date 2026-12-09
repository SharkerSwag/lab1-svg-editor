import { SvgCheck, type CheckResult } from './SvgCheck.js';

interface CommandRegistration {
  readonly name: string;
  readonly description: string;
  readonly input: { readonly hint: string };
  readonly recordInput: boolean;
  handler(invocation: { readonly rawInput: string }): CheckResult;
}

interface SvgCheckContext {
  readonly commands: { register(definition: CommandRegistration): unknown };
}

export const name = 'svg-check';
export const inject = ['commands'];

export function apply(ctx: SvgCheckContext): void {
  const inspector = new SvgCheck();
  ctx.commands.register({
    name,
    description: 'Check pasted SVG structure and duplicate IDs without a model request',
    input: { hint: '<svg>…</svg>' },
    recordInput: false,
    handler: ({ rawInput }) => inspector.inspect(rawInput),
  });
}
