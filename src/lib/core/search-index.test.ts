import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SAMPLE_ID, SAMPLE_PAGES } from '../mock/sample-paper.ts';
import { HashEmbedder } from './embedder.ts';
import { PassageSplitter } from './passage-splitter.ts';
import { SEARCH_MODE, SearchIndex } from './search-index.ts';

const passages = new PassageSplitter().split(SAMPLE_ID, SAMPLE_PAGES);
const index = () => {
  const i = new SearchIndex(new HashEmbedder());
  i.add(passages);
  return i;
};

describe('SearchIndex', () => {
  it('finds the passage that answers the question', () => {
    assert.match(index().search('who covered the desk', 1)[0]?.passage.text ?? '', /covered the desk/);
  });

  it('finds other forms of a word by vectors when full text cannot', () => {
    const query = 'organisers';
    assert.equal(index().search(query, 3, { mode: SEARCH_MODE.TEXT }).length, 0);
    assert.match(index().search(query, 1, { mode: SEARCH_MODE.VECTOR })[0]?.passage.text ?? '', /organise/);
  });

  it('puts a passage found by both lists above one found by a single list', () => {
    const [first] = index().search('missed alarms without naps', 5);
    assert.ok(first?.textRank && first.vectorRank);
  });

  it('returns nothing for an empty query', () => {
    assert.deepEqual(index().search('  ', 5), []);
  });

  it('does not add the same passages twice', () => {
    const i = index();
    i.add(passages);
    const ids = i.search('alarms', 50).map((h) => h.passage.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it('searches one paper when asked to', () => {
    assert.deepEqual(index().search('alarms', 5, { paperId: 'other' }), []);
  });
});
