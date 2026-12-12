const BACK_VOWELS = "aıou"
const VOWELS = "aeıioöuü"
/** Consonants after which the suffix's d turns to t ("fıstıkçı şahap"). */
const VOICELESS = "çfhkpsşt"

/**
 * A place name with the Turkish locative and "-ki": "Türkiye'deki", "Almanya'daki", "Birleşik Krallık'taki",
 * "ABD'deki". The suffix follows the last vowel (front: de, back: da) and turns d into t after a voiceless
 * consonant. An all-capital abbreviation is read letter by letter, so it follows its last letter's name
 * (D is "de", A is "a"). A possessive compound takes a buffer n ("Birleşik Devletleri'ndeki").
 */
export function turkishLocativeAdjective(name: string): string {
  const word = name.trim().split(/\s+/).at(-1) ?? name
  const abbreviation = word.length > 1 && word === word.toLocaleUpperCase("tr")
  // A consonant letter's name ends in "e" (be, ce, de…); a vowel letter is just itself.
  const sound = abbreviation
    ? (() => {
        const last = word.at(-1)?.toLocaleLowerCase("tr") ?? ""
        return VOWELS.includes(last) ? last : `${last}e`
      })()
    : word.toLocaleLowerCase("tr")
  const lastVowel = [...sound].reverse().find((letter) => VOWELS.includes(letter)) ?? "e"
  const lastLetter = sound.at(-1) ?? ""
  const consonant = VOICELESS.includes(lastLetter) ? "t" : "d"
  const vowel = BACK_VOWELS.includes(lastVowel) ? "a" : "e"
  // A compound ending in the possessive "-leri/-ları" (Birleşik Devletleri) takes a buffer n.
  const buffer = !abbreviation && /l[ae]r[iı]$/.test(sound) ? "n" : ""
  return `${name}'${buffer}${consonant}${vowel}ki`
}
