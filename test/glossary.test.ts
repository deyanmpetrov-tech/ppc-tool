import { describe, it, expect } from 'vitest';
import { findTerm, GLOSSARY } from '../src/ui/text';

describe('explained terms are found in the forms a sentence needs', () => {
  it('Bulgarian definite and plural forms, English plurals, whole words only', () => {
    const at = (text: string, lang: 'bg' | 'en') => { const m = findTerm(text, lang); return m ? text.slice(m.i, m.i + m.len) : null; };
    expect(at('закъснелите конверсии още пристигат', 'bg')).toBe('закъснелите конверсии');
    expect(at('Закъснелите още пристигат', 'bg')).toBe(null); // only the whole term is a term
    expect(at('виж конверсията от вчера', 'bg')).toBe('конверсията');
    expect(at('две конверсии днес', 'bg')).toBe('конверсии');
    expect(at('кажи на отговорника за акаунта', 'bg')).toBe('отговорника за акаунта');
    expect(at('late conversions are still arriving', 'en')).toBe('late conversions');
    expect(at('two conversions today', 'en')).toBe('conversions');
    expect(at('open the settings', 'en')).toBe(null);
  });
  it('every term in the glossary finds itself in both languages', () => {
    for (const [k, g] of Object.entries(GLOSSARY)) for (const lang of ['bg', 'en'] as const) expect(findTerm(`x ${g.term[lang]} y`, lang)?.k ?? null, `${k} ${lang}`).not.toBe(null);
  });
});
