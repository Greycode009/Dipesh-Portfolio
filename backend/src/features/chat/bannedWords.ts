const LOOKALIKES: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i',
};

/** One form for every way of writing a letter: accents, capitals, full width. */
export const normalise = (text: string) =>
  text
    .normalize('NFKD')
    // Latin accents only. Nepali vowel signs are part of the word.
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    // Invisible characters used to split a word up.
    .replace(/[\u200b\u2060\ufeff\u00ad]/g, '')
    .toLowerCase();

const undisguise = (text: string) =>
  text.replace(/[013457@$!]/g, (character) => LOOKALIKES[character]);

const PART = '[\\p{L}\\p{N}\\p{M}]';
const escape = (character: string) =>
  /\s/.test(character) ? '\\s+' : character.replace(/[\\^$.*+?()[\]{}|/-]/, '\\$&');

function pattern(banned: string) {
  const anyEnding = banned.endsWith('*');
  const word = normalise(banned.replace(/\*+$/, ''));

  // "ass" becomes a{1,} s{2,}: stretched letters match, but "as" does not.
  const runs = [...word.matchAll(/(.)\1*/gsu)].map(([run, character]) => ({
    character: escape(character),
    count: [...run].length,
  }));
  const whole = runs
    .map(({ character, count }) => `(?:${character}){${count},}`)
    .join('');
  // Every letter apart, as in "b a d" or "b.a.d". Not "he'll" for "hell".
  const letters = [...word.replace(/\s+/g, '')].map(escape);
  const apart = letters.length > 2 ? `|${letters.join('[^\\p{L}\\p{N}\\p{M}]+')}` : '';

  return new RegExp(
    `(?<!${PART})(?:${whole}${anyEnding ? `${PART}*` : ''}${apart})(?!${PART})`,
    'u',
  );
}

export function containsBannedWord(text: string, banned: readonly string[]) {
  const plain = normalise(text);
  const bare = undisguise(plain);
  return banned.some((word) => {
    const banner = pattern(word);
    return banner.test(plain) || banner.test(bare);
  });
}
