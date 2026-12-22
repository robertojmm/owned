import assert from 'node:assert/strict';
import { test } from 'node:test';

import { detectLanguage } from './detect-language';

const TEXTS: Record<string, string> = {
  es: 'Paul Atreides se ha convertido en emperador del universo conocido, pero su poder es más de lo que un hombre puede soportar. Los Fremen lo adoran como a un dios y las casas que derrocó conspiran contra él.',
  en: 'Dune Messiah continues the story of Paul Atreides, better known and feared as the man christened Muad Dib. As Emperor of the known universe, he possesses more power than a single man was ever meant to wield.',
  fr: "Paul Atreides est devenu l'empereur de l'univers connu, mais son pouvoir est plus grand que ce qu'un homme peut supporter. Les Fremen le vénèrent comme un dieu et les maisons qu'il a renversées complotent contre lui.",
  de: 'Paul Atreides ist der Kaiser des bekannten Universums geworden, aber seine Macht ist größer, als ein Mensch ertragen kann. Die Fremen verehren ihn wie einen Gott und die Häuser, die er gestürzt hat, verschwören sich gegen ihn.',
  it: "Paul Atreides è diventato l'imperatore dell'universo conosciuto, ma il suo potere è più di quanto un uomo possa sopportare. I Fremen lo adorano come un dio e le casate che ha rovesciato cospirano contro di lui.",
  pt: 'Paul Atreides tornou-se o imperador do universo conhecido, mas o seu poder é mais do que um homem pode suportar. Os Fremen adoram-no como a um deus e as casas que ele derrubou conspiram contra ele.',
};

test('tells the language of a synopsis', () => {
  for (const [language, text] of Object.entries(TEXTS)) {
    assert.equal(detectLanguage(text), language, text);
  }
});

test('does not guess from too little text', () => {
  for (const text of [undefined, '', 'Dune', 'It', '1984', 'El mesías de Dune']) {
    assert.equal(detectLanguage(text), undefined, text);
  }
});
