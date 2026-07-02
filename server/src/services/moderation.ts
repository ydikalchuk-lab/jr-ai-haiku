const BLOCKLIST: string[] = [
  // Українська
  'блядь', 'сука', 'пізда', 'хуй', 'їбати', 'гівно', 'єбать',
  'залупа', 'мудак', 'падла', 'курва', 'срака', 'довбойоб',
  // English
  'fuck', 'shit', 'asshole', 'bitch', 'cunt', 'dick',
  'bastard', 'whore', 'slut', 'piss', 'dumbass', 'jackass',
  // Polish
  'kurwa', 'chuj', 'pierdol', 'jebac', 'skurwysyn', 'dupa',
  // German
  'fotze', 'scheiss', 'arschloch', 'wichser', 'hure',
  // French
  'putain', 'merde', 'connard', 'salope', 'enculé',
  // Spanish
  'puta', 'mierda', 'cabrón', 'coño', 'joder', 'pendejo',
  // Italian
  'stronzo', 'cazzo', 'puttana', 'merda', 'vaffanculo',
  // Portuguese
  'caralho', 'puta', 'merda', 'foda', 'buceta',
  // Russian (for content that might slip through)
  'блять', 'сука', 'пизда', 'хуй', 'ебать', 'говно',
  // Japanese (casual strong words)
  'くそ', 'ばかやろう', 'ちくしょう',
  // Chinese
  '他妈的', '傻逼', '混蛋',
  // Korean
  '씨발', '개새끼', '병신',
  // Arabic
  'كس', 'زب', 'منيوك', 'شرموطة',
  // Hate & aggression terms (cross-language)
  'kill yourself', 'kys', 'nazi', 'terrorist',
  'убий', 'вбий', 'знищ', 'смерть',
];

export function checkContent(keywords: string[]): { passed: boolean; reason?: string } {
  const lower = keywords.map(k => k.toLowerCase().trim());
  for (const word of lower) {
    for (const bad of BLOCKLIST) {
      if (word === bad || word.includes(bad)) {
        return { passed: false, reason: `Заборонене слово: "${word}"` };
      }
    }
  }
  return { passed: true };
}
