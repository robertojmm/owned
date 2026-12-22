import type { Nullish } from '@owned/custom-types';

const STOP_WORDS: Record<string, string> = {
  es: 'de la que el en y los se del las un por con no una su para es al lo como más pero sus le ya o este porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos esto antes algunos unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros vida mundo historia novela años hace',
  en: 'the of and to in is that it was for on are as with his they at be this from have or by one had not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could make than first been its who now people my made over did down only way find may long little very after just where most know life world story novel years',
  fr: 'le la les de des et est un une du que qui dans pour pas sur au avec ce il elle sont par plus ses son leur mais ou où cette aux nous vous été être fait comme tout tous aussi même entre vie monde histoire roman ans',
  de: 'der die und das ist nicht ein eine zu den von mit sich des auf für im dem auch es an als nach wie aus bei einem einer eines oder aber wird werden sind wurde hat haben noch nur sein seine ihre ihr leben welt geschichte roman jahre',
  it: 'il di che è e la per un una non sono del della le gli con si da ma come anche nel nella questo questa alla alle dei delle suo sua loro più tra quando vita mondo storia romanzo anni',
  pt: 'de que e o a do da em um uma para é com não os as dos das se na no mais por ao seu sua como mas foi ele ela são pelo pela também muito entre quando vida mundo história romance anos',
};
const MIN_HITS = 3;
const MIN_LEAD = 1.5;

const LANGUAGES_OF = new Map<string, string[]>();

for (const [language, words] of Object.entries(STOP_WORDS)) {
  for (const word of words.split(' ')) {
    LANGUAGES_OF.set(word, [...(LANGUAGES_OF.get(word) ?? []), language]);
  }
}

export function detectLanguage(text: Nullish<string>): Nullish<string> {
  const hits = new Map<string, number>();

  for (const word of text?.toLowerCase().match(/\p{L}+/gu) ?? []) {
    const languages = LANGUAGES_OF.get(word);

    if (languages?.length === 1) {
      hits.set(languages[0], (hits.get(languages[0]) ?? 0) + 1);
    }
  }

  const [best, second] = [...hits].sort(([, a], [, b]) => b - a);

  if (!best || best[1] < MIN_HITS || (second && best[1] < second[1] * MIN_LEAD)) {
    return undefined;
  }

  return best[0];
}
