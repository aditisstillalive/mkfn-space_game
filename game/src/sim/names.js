// Original star and planet names, grown from syllables: every system gets a name nobody else
// uses, and its bodies take the star's name plus a numeral.

const STARTS = ['Ae', 'Bra', 'Ca', 'Dor', 'Ele', 'Fen', 'Gal', 'Hes', 'Ira', 'Jun', 'Kel', 'Lio', 'Mor', 'Ny', 'Osk', 'Pell', 'Qua', 'Rhe', 'Sol', 'Tav', 'Ul', 'Ves', 'Wyn', 'Xan', 'Yor', 'Zel', 'Tho', 'Mir', 'Ast', 'Cor'];
const MIDDLES = ['', '', 'ra', 'li', 'mo', 'ne', 'ta', 'vi', 'sa', 'do', 'ri', 'en', 'ka'];
const ENDS = ['ra', 'nis', 'dor', 'th', 'mir', 'lux', 'vel', 'on', 'eth', 'is', 'ar', 'ion', 'ae', 'um', 'ix', 'quel', 'yn'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

/** A pronounceable, unused star name drawn from `rand`; `taken` holds names already given. */
export function starName(rand, taken) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const name = rand.pick(STARTS) + rand.pick(MIDDLES) + rand.pick(ENDS);
    if (!taken.has(name) && name.length <= 10) {
      taken.add(name);
      return name;
    }
  }
  const fallback = `Kx-${taken.size}`;
  taken.add(fallback);
  return fallback;
}

export function bodyName(star, index) {
  return `${star} ${NUMERALS[index] ?? index + 1}`;
}
