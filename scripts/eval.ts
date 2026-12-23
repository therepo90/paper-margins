/** How often search puts the right passage first, or in the first three: full text, vectors, both. */
import { HashEmbedder } from '../src/lib/core/embedder.ts';
import { PassageSplitter } from '../src/lib/core/passage-splitter.ts';
import { SEARCH_MODE, SearchIndex } from '../src/lib/core/search-index.ts';
import { SAMPLE_ID, SAMPLE_PAGES } from '../src/lib/mock/sample-paper.ts';

const QUESTIONS: [question: string, expected: string][] = [
  ['When is attention lowest at night?', 'Night work goes against'],
  ['Who took part in laboratory studies before?', 'Earlier work looked'],
  ['How many operators participated?', 'Twenty-two operators'],
  ['When is an alarm counted as missed?', 'The control system logged'],
  ['How was sleepiness rated?', 'The control system logged'],
  ['Who replaced the operator during a nap?', 'During the nap a colleague'],
  ['What share of alarms was missed without naps?', 'Operators missed 4.2%'],
  ['What about people who could not sleep?', 'Five operators said'],
  ['How long did the effect last?', 'A short nap was followed'],
  ['Could plants offer a quiet break?', 'Resting without sleep'],
  ['Did the order of weeks matter?', 'The weeks with naps always'],
  ['Were there any accidents?', 'The weeks with naps always'],
  ['What should be studied next?', 'Twenty minutes of rest'],
  ['Why do operators ignore alarms?', 'Night work goes against'],
];

const index = new SearchIndex(new HashEmbedder());
index.add(new PassageSplitter().split(SAMPLE_ID, SAMPLE_PAGES));
console.log(`${QUESTIONS.length} questions\n`);
for (const mode of Object.values(SEARCH_MODE)) {
  const recall = (n: number) =>
    QUESTIONS.filter(([question, expected]) => index.search(question, n, { mode }).some((h) => h.passage.text.startsWith(expected))).length / QUESTIONS.length;
  console.log(`${mode.padEnd(7)} recall@1 ${recall(1).toFixed(2)}   recall@3 ${recall(3).toFixed(2)}`);
}
