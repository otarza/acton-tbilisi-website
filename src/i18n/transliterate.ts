/**
 * Georgian → Latin letters (the national romanisation system, 2002), for names on English pages that have no
 * translation of their own: "ვახტანგ მეგრელიშვილი" → "Vakhtang Megrelishvili".
 */
const MAP: Record<string, string> = {
  ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i', კ: 'k', ლ: 'l', მ: 'm', ნ: 'n', ო: 'o', პ: 'p',
  ჟ: 'zh', რ: 'r', ს: 's', ტ: 't', უ: 'u', ფ: 'p', ქ: 'k', ღ: 'gh', ყ: 'q', შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: 'ts',
  ჭ: 'ch', ხ: 'kh', ჯ: 'j', ჰ: 'h',
};

export function transliterate(text: string): string {
  return text
    .split(/(\s+|-)/)
    .map((word) => {
      const latin = [...word].map((ch) => MAP[ch] ?? ch).join('');
      return latin === word ? word : latin.charAt(0).toUpperCase() + latin.slice(1);
    })
    .join('');
}
