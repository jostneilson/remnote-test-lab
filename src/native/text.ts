import type { RNPlugin } from '@remnote/plugin-sdk';

/** Live RemNote can emit richer text atoms than this SDK's bridge validator accepts. */
export async function plainText(plugin: RNPlugin, input: unknown): Promise<string> {
    if (input == null) return '';
    if (typeof input === 'string') return input;
    if (!Array.isArray(input)) return atomText(plugin, input);
    // Plain strings and formatted text do not need a bridge round trip.
    return (await Promise.all(input.map(atom => atomText(plugin, atom)))).join('');
}
async function atomText(plugin: RNPlugin, atom: any): Promise<string> {
    if (atom == null) return '';
    if (typeof atom === 'string') return atom;
    if (Array.isArray(atom)) return plainText(plugin, atom);
    if (typeof atom.text === 'string') return atom.text;
    if (Array.isArray(atom.text)) return plainText(plugin, atom.text);
    // Card delimiters and decorative icons have no question text.
    if (['s', 'fi', 'ai', 'di'].includes(atom.i)) return '';
    try { return await plugin.richText.toString([atom]); }
    catch {
        // Preserve unresolved identity instead of silently dropping reference/image content.
        const id = atom._id || atom.remId || atom.id;
        return id ? `[Rem ${id}]` : `[${atom.i || 'rich text'}: ${atom.alt || atom.url || JSON.stringify(atom)}]`;
    }
}
