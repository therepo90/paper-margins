import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HashEmbedder } from '../core/embedder.ts';
import { PassageSplitter } from '../core/passage-splitter.ts';
import { SearchIndex } from '../core/search-index.ts';
import { MockAnswerer } from './mock-answerer.ts';
import { SAMPLE_ID, SAMPLE_PAGES } from './sample-paper.ts';

const index = new SearchIndex(new HashEmbedder());
index.add(new PassageSplitter().split(SAMPLE_ID, SAMPLE_PAGES));

describe('MockAnswerer', () => {
  it('answers with a sentence from the paper and its source', () => {
    const reply = new MockAnswerer(index).answer(SAMPLE_ID, 'When does an alarm count as missed?');
    assert.match(reply.body, /within 90 seconds/);
    assert.equal(reply.source?.page, 2);
  });

  it('says so when the paper has nothing about it', () => {
    assert.equal(new MockAnswerer(index).answer(SAMPLE_ID, 'xylophone?').source, null);
  });
});
