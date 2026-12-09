import { SaxesParser } from 'saxes';

export interface CheckResult {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

export class SvgCheck {
  static readonly maxBytes = 256 * 1024;

  inspect(raw: string): CheckResult {
    const source = raw.trim();
    if (source === '') { return { kind: 'error', text: 'Usage: /svg-check <svg>…</svg>' }; }
    if (Buffer.byteLength(source, 'utf8') > SvgCheck.maxBytes) {
      return { kind: 'error', text: 'SVG input exceeds 256 KiB.' };
    }

    const parser = new SaxesParser({ xmlns: true });
    const ids = new Set<string>();
    const duplicates = new Set<string>();
    const counts = new Map<string, number>();
    let root = '';
    let depth = 0;
    let maxDepth = 0;
    let issue: string | undefined;
    parser.on('doctype', () => { issue ??= 'DOCTYPE is not accepted.'; });
    parser.on('error', (error) => { issue ??= error.message; });
    parser.on('opentag', (tag) => {
      if (depth === 0) {
        root = tag.local;
        if (tag.uri !== '' && tag.uri !== 'http://www.w3.org/2000/svg') { issue ??= 'Root is not in the SVG namespace.'; }
      } else {
        counts.set(tag.local, (counts.get(tag.local) ?? 0) + 1);
      }
      const id = tag.attributes.id?.value;
      if (id !== undefined) {
        if (id.trim() === '' || /\s/u.test(id)) { issue ??= 'An id is empty or contains whitespace.'; }
        if (ids.has(id)) { duplicates.add(id); }
        ids.add(id);
      }
      depth += 1;
      maxDepth = Math.max(maxDepth, depth);
    });
    parser.on('closetag', () => { depth -= 1; });
    try { parser.write(source).close(); }
    catch (error: unknown) { issue ??= error instanceof Error ? error.message : 'Unable to parse SVG.'; }
    if (issue !== undefined) { return { kind: 'error', text: `Invalid SVG: ${issue}` }; }
    if (root !== 'svg') { return { kind: 'error', text: 'Expected an <svg> root element.' }; }

    const inventory = [...counts.entries()].map(([name, count]) => `${name}: ${count}`).join(', ');
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
    const summary = [
      `Elements below root: ${total}`,
      `Maximum depth (root = 1): ${maxDepth}`,
      `Types: ${inventory || '(none)'}`,
      `Duplicate IDs: ${duplicates.size === 0 ? '(none)' : [...duplicates].sort().join(', ')}`,
    ].join('\n');
    return { kind: duplicates.size === 0 ? 'success' : 'error', text: summary };
  }
}
