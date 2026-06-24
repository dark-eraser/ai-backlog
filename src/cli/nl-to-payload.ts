import { determinePersona } from '../agents/personas';

export function parseNaturalLanguageToPayload(text: string) {
  const t = text.trim();
  const lowered = t.toLowerCase();
  let type = 'generic-task';

  if (/\bfix(es|ed|ing)?\b|\bbug\b|\berror\b|\bcrash\b/.test(lowered)) type = 'bugfix';
  else if (/\btest(s|ing)?\b|\bcoverage\b|\bunittest\b|\bintegration\b/.test(lowered)) type = 'test';
  else if (/\brefactor(s|ing)?\b|\bcleanup\b|\brename\b/.test(lowered)) type = 'refactor';
  else if (/\bdoc(s|umentation)?\b|\breadme\b|\bdocs\b/.test(lowered)) type = 'documentation';
  else if (/\badd\b|\bimplement\b|\bcreate\b|\bfeature\b/.test(lowered)) type = 'feature';

  const firstSentence = t.split(/[\.\n]/)[0].trim();
  const title = firstSentence.length > 80 ? firstSentence.slice(0, 77) + '...' : firstSentence;

  // Extract keywords (simple heuristic: words of length 4+ that are not stopwords)
  const stopwords = new Set(['the','this','that','with','from','into','for','and','or','but','a','an','to','of','on','in']);
  const words = t
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.toLowerCase())
    .filter((w) => w.length >= 4 && !stopwords.has(w));
  const keywords = Array.from(new Set(words)).slice(0, 8);

  const persona = determinePersona(text);

  return {
    type,
    title,
    description: t,
    keywords,
    persona,
    created_at: Date.now(),
  };
}
