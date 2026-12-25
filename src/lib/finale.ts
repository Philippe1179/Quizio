import {
  COUNTRY_ROWS, ELEMENTS_BY_FAME, OTHER_LISTS, PRESIDENTS_BY_FAME, STATE_ROWS,
} from '@/data/finaleLists';
import { FINALE_ORDER } from '@/data/dailyLevels';

export const FINALE_SECONDS = 30;
export const FINALE_MAX = 50;
const FINALE_MIN = 10;

type Item = { name: string; aliases: string[]; marks: string; places: string };

/** Everything a player could mean, right or wrong, from most to least famous. */
type List = { noun: string; items: Item[] };

export type FinalePrompt = {
  id: string;
  /** Reads after "Name the rarest". */
  text: string;
  list: List;
  /** The right answers, from most to least famous. */
  valid: Item[];
};

export type FinaleAnswer = { name: string; points: number };

export type Judgement =
  | { kind: 'right'; answer: FinaleAnswer }
  | { kind: 'wrong'; message: string };

// ── Lists ─────────────────────────────────────────────────────────────────────

const lines = (text: string) => text.trim().split('\n').map((line) => line.split('|'));
const split = (text: string, by = ',') => text.split(by).map((s) => s.trim()).filter(Boolean);
const plain = (name: string, aliases: string[] = []): Item => ({ name, aliases, marks: '', places: '' });

const countryRows = lines(COUNTRY_ROWS);
const stateRows = lines(STATE_ROWS);

const countries: List = {
  noun: 'a country',
  items: countryRows.map(([name, places, marks, , aliases]) => ({
    name, places, marks, aliases: split(aliases),
  })),
};

const CAPITAL_ALIASES: Record<string, string[]> = {
  'Washington, D.C.': ['Washington', 'DC'],
  Kyiv: ['Kiev'],
  Bern: ['Berne'],
  Astana: ['Nur-Sultan'],
  Ulaanbaatar: ['Ulan Bator'],
  Yaren: ['Yaren District'],
  Naypyidaw: ['Nay Pyi Taw'],
  'Luxembourg City': ['Luxembourg'],
  'Sri Jayawardenepura Kotte': ['Kotte'],
  'South Tarawa': ['Tarawa'],
  "N'Djamena": ['Ndjamena'],
  "Nuku'alofa": ['Nukualofa'],
};

const capitals: List = {
  noun: 'a capital city',
  items: countryRows.flatMap(([, places, , names]) =>
    names.split('/').map((name) => ({ ...plain(name, CAPITAL_ALIASES[name]), places }))),
};

const states: List = {
  noun: 'a US state',
  items: stateRows.map(([name, marks]) => ({ ...plain(name), marks })),
};

const stateCapitals: List = {
  noun: 'a US state capital',
  items: stateRows.map(([, , capital]) => plain(capital)),
};

const elements: List = {
  noun: 'an element',
  items: split(ELEMENTS_BY_FAME).map((name) => plain(name, {
    Aluminum: ['Aluminium'], Sulfur: ['Sulphur'], Cesium: ['Caesium'], Tungsten: ['Wolfram'],
  }[name])),
};

const presidents: List = {
  noun: 'a US president',
  items: split(PRESIDENTS_BY_FAME).map((name) => {
    const words = name.split(' ');
    const last = name === 'Martin Van Buren' ? 'Van Buren' : words[words.length - 1];
    const nicknames: Record<string, string[]> = {
      'John F. Kennedy': ['JFK', 'Jack Kennedy'],
      'Franklin D. Roosevelt': ['FDR', 'Franklin Delano Roosevelt'],
      'Theodore Roosevelt': ['Teddy Roosevelt', 'TR'],
      'Lyndon B. Johnson': ['LBJ'],
      'George H. W. Bush': ['Bush Senior', 'HW Bush', 'George Bush Senior', 'George HW Bush', 'George Bush'],
      'George W. Bush': ['Bush Junior', 'W Bush', 'George Bush Junior', 'George Bush'],
      'John Quincy Adams': ['JQA', 'Quincy Adams'],
      'Dwight D. Eisenhower': ['Ike'],
      'William Henry Harrison': ['WH Harrison'],
    };
    // “John Adams” means the elder one.
    const short = name === 'John Quincy Adams' ? [] : [`${words[0]} ${last}`];
    return plain(name, [last, ...short, ...(nicknames[name] ?? [])]);
  }),
};

function other(noun: string, text: string, teams = false): List {
  const items = split(text).map((entry) => {
    const [name, ...aliases] = split(entry, '=');
    if (!teams) return plain(name, aliases);
    const nickname = name.match(/(?:Red Sox|White Sox|Blue Jays|Trail Blazers|\S+)$/)![0];
    const city = name.slice(0, -nickname.length).trim();
    return plain(name, [nickname, ...(city ? [city] : []), ...aliases]);
  });
  return { noun, items };
}

// ── Prompts ───────────────────────────────────────────────────────────────────

const prompts: FinalePrompt[] = [];
const practice: FinalePrompt[] = [];

function add(id: string, text: string, list: List, fits: (item: Item) => boolean = () => true, to = prompts) {
  to.push({ id, text, list, valid: list.items.filter(fits) });
}

const marked = (mark: string) => (item: Item) => item.marks.includes(mark);
const inPlace = (place: string) => (item: Item) => item.places.includes(place);
const named = (names: string) => {
  const set = new Set(split(names));
  return (item: Item) => set.has(item.name);
};
/** `also` lists answers whose other common name starts with the letter. */
const startsWith = (letter: string, also = '') => {
  const extra = named(also);
  return (item: Item) => item.name.startsWith(letter) || extra(item);
};

add('landlocked', 'country you can that has no ocean coastline', countries, marked('L'));
add('islands', 'island country you can', countries, marked('I'));
add('eu', 'country you can that is in the European Union', countries, marked('U'));
add('nato', 'country you can that is in NATO', countries, marked('T'));
add('borders-russia', 'country you can that borders Russia', countries,
  named('Azerbaijan, Belarus, China, Estonia, Finland, Georgia, Kazakhstan, Lithuania, Latvia, Mongolia, Norway, Poland, North Korea, Ukraine'));
add('borders-china', 'country you can that borders China', countries,
  named('Afghanistan, Bhutan, India, Kazakhstan, Kyrgyzstan, Laos, Myanmar, Mongolia, Nepal, Pakistan, North Korea, Russia, Tajikistan, Vietnam'));
add('borders-brazil', 'country you can that borders Brazil', countries,
  named('Argentina, Bolivia, Colombia, Guyana, Peru, Paraguay, Suriname, Uruguay, Venezuela'));
add('borders-germany', 'country you can that borders Germany', countries,
  named('Austria, Belgium, Switzerland, Czechia, Denmark, France, Luxembourg, Netherlands, Poland'));
for (const [letter, also] of [
  ['A'], ['B'], ['C', 'Ivory Coast'], ['E', 'Timor-Leste'], ['G'], ['I'], ['K'], ['L'], ['M'], ['N'], ['P'],
  ['S', 'Eswatini'], ['T'], ['U'],
]) {
  add(`country-${letter}`, `country you can that starts with ${letter}`, countries, startsWith(letter, also));
}
for (const [place, name] of [
  ['A', 'Africa'], ['S', 'Asia'], ['E', 'Europe'], ['N', 'North America, including Central America and the Caribbean'],
  ['M', 'South America'], ['O', 'Oceania'],
]) {
  add(`country-in-${place}`, `country you can in ${name}`, countries, inPlace(place));
  if (place !== 'O' && place !== 'M') add(`capital-in-${place}`, `capital city you can in ${name}`, capitals, inPlace(place));
}
for (const letter of ['B', 'M', 'P', 'S', 'T']) {
  add(`capital-${letter}`, `capital city you can that starts with ${letter}`, capitals, startsWith(letter));
}

add('states-canada', 'US state you can that borders Canada, by land or water', states, marked('C'));
add('states-atlantic', 'US state you can on the Atlantic coast', states, marked('A'));
for (const letter of ['M', 'N']) {
  add(`state-${letter}`, `US state you can that starts with ${letter}`, states, startsWith(letter));
}
add('states-end-a', 'US state you can that ends with the letter A', states, (s) => s.name.endsWith('a'));
add('states-two-words', 'US state you can with a two-word name', states, (s) => s.name.includes(' '));
add('state-capitals', 'US state capital you can', stateCapitals);

for (const letter of ['A', 'B', 'C', 'N', 'P', 'R', 'S', 'T']) {
  add(`element-${letter}`, `element you can that starts with ${letter}`, elements, startsWith(letter));
}
add('elements-not-ium', 'element you can that doesn’t end in “ium”', elements, (e) => !/ium$/.test(e.name));
add('elements-one-letter', 'element you can with a one-letter symbol', elements,
  named('Hydrogen, Boron, Carbon, Nitrogen, Oxygen, Fluorine, Phosphorus, Sulfur, Potassium, Vanadium, Yttrium, Iodine, Tungsten, Uranium'));
add('elements-gas', 'element you can that is a gas at room temperature', elements,
  named('Hydrogen, Nitrogen, Oxygen, Fluorine, Chlorine, Helium, Neon, Argon, Krypton, Xenon, Radon'));

add('presidents-early', 'US president you can who took office before 1900', presidents,
  named('George Washington, John Adams, Thomas Jefferson, James Madison, James Monroe, John Quincy Adams, Andrew Jackson, Martin Van Buren, William Henry Harrison, John Tyler, James K. Polk, Zachary Taylor, Millard Fillmore, Franklin Pierce, James Buchanan, Abraham Lincoln, Andrew Johnson, Ulysses S. Grant, Rutherford B. Hayes, James A. Garfield, Chester A. Arthur, Grover Cleveland, Benjamin Harrison, William McKinley'));
add('presidents-died', 'US president you can who died in office', presidents,
  named('William Henry Harrison, Zachary Taylor, Abraham Lincoln, James A. Garfield, William McKinley, Warren G. Harding, Franklin D. Roosevelt, John F. Kennedy'));

add('nba', 'NBA team you can', other('an NBA team', OTHER_LISTS.nba, true));
add('nfl', 'NFL team you can', other('an NFL team', OTHER_LISTS.nfl, true));
add('mlb', 'Major League Baseball team you can', other('an MLB team', OTHER_LISTS.mlb, true));
add('greek', 'letter of the Greek alphabet you can', other('a Greek letter', OTHER_LISTS.greek));
add('zodiac', 'sign of the zodiac you can', other('a zodiac sign', OTHER_LISTS.zodiac));
add('shakespeare', 'Shakespeare play you can', other('a Shakespeare play', OTHER_LISTS.shakespeare));
add('olympics', 'city you can that has hosted the Summer Olympics', other('a Summer Olympics host', OTHER_LISTS.olympics));
add('world-cup', 'country you can that has hosted the men’s soccer World Cup', other('a men’s World Cup host', OTHER_LISTS.worldCupHosts));
add('bond', 'James Bond movie you can', other('a James Bond movie', OTHER_LISTS.bond));
add('provinces', 'Canadian province or territory you can', other('a Canadian province or territory', OTHER_LISTS.provinces));

add('any-country', 'country in the world you can', countries, undefined, practice);
add('any-capital', 'capital city you can', capitals, undefined, practice);
add('any-state', 'US state you can', states, undefined, practice);
add('any-element', 'chemical element you can', elements, undefined, practice);
add('any-president', 'US president you can', presidents, undefined, practice);

const byId = new Map(prompts.map((p) => [p.id, p]));

/** Everyone gets the same finale each day. */
export function finaleForDay(day: number): FinalePrompt {
  return byId.get(FINALE_ORDER[day % FINALE_ORDER.length])!;
}

/** Finales for the Practice page, which never come up in the daily quiz. */
export const practiceFinales: readonly FinalePrompt[] = practice;

// ── Judging ───────────────────────────────────────────────────────────────────

function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/&/g, ' and ')
    .replace(/['’‘`.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '')
    .replace(/^st /, 'saint ');
}

/** Letters to add, drop, change or swap to turn one word into the other. */
function typos(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, rows[i - 2][j - 2] + 1);
      }
      rows[i].push(best);
    }
  }
  return rows[a.length][b.length];
}

const typosAllowed = (name: string) => (name.length <= 4 ? 0 : name.length <= 8 ? 1 : 2);

/** The items the player could mean: an exact name if there is one, otherwise the closest near miss. */
function matches(typed: string, items: Item[]): Item[] {
  let closest = Infinity;
  let found: Item[] = [];
  for (const item of items) {
    let distance = Infinity;
    for (const name of [item.name, ...item.aliases].map(normalize)) {
      if (name === typed) { distance = 0; break; }
      const allowed = typosAllowed(name);
      if (Math.abs(name.length - typed.length) > allowed) continue;
      const d = typos(typed, name);
      if (d <= allowed) distance = Math.min(distance, d);
    }
    if (distance === Infinity || distance > closest) continue;
    if (distance < closest) found = [];
    closest = distance;
    found.push(item);
  }
  return found;
}

function pointsFor(prompt: FinalePrompt, item: Item): number {
  const place = prompt.valid.indexOf(item) / Math.max(1, prompt.valid.length - 1);
  return Math.round(FINALE_MIN + (FINALE_MAX - FINALE_MIN) * place);
}

export function judge(prompt: FinalePrompt, text: string): Judgement {
  const typed = normalize(text);
  if (!typed) return { kind: 'wrong', message: `Type ${prompt.list.noun} first.` };

  const found = matches(typed, prompt.list.items);
  if (found.length === 0) {
    return { kind: 'wrong', message: `“${text.trim()}” isn’t ${prompt.list.noun} we know. Try again.` };
  }
  if (found.length > 1) {
    const names = found.length <= 3 ? `: ${found.map((i) => i.name).join(' or ')}` : '';
    return { kind: 'wrong', message: `Which one do you mean${names}? Type the full name.` };
  }
  const [item] = found;
  if (!prompt.valid.includes(item)) {
    return { kind: 'wrong', message: `${item.name} doesn’t fit this one. Try again.` };
  }
  return { kind: 'right', answer: { name: item.name, points: pointsFor(prompt, item) } };
}

/** Up to two answers that would have scored more, the rarest one last. */
export function rarerAnswers(prompt: FinalePrompt, points: number): FinaleAnswer[] {
  const rarer = prompt.valid
    .map((item) => ({ name: item.name, points: pointsFor(prompt, item) }))
    .filter((a) => a.points > points);
  if (rarer.length <= 2) return rarer;
  return [rarer[Math.floor(rarer.length / 2)], rarer[rarer.length - 1]];
}
