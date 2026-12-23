import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PassageSplitter } from './passage-splitter.ts';

describe('PassageSplitter', () => {
  it('uses headings as sections and keeps the page', () => {
    const [a, b] = new PassageSplitter().split('p', [
      { page: 1, blocks: ['1 Introduction', 'First text.'] },
      { page: 2, blocks: ['Second text.'] },
    ]);
    assert.deepEqual([a?.section, a?.page, a?.text], ['1 Introduction', 1, 'First text.']);
    assert.deepEqual([b?.section, b?.page], ['1 Introduction', 2]);
  });

  it('cuts long text between sentences and loses nothing', () => {
    const text = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
    const parts = new PassageSplitter(100).split('p', [{ page: 1, blocks: [text] }]).map((p) => p.text);
    assert.ok(parts.length > 1 && parts.every((p) => p.length <= 100 && p.endsWith('.')));
    assert.equal(parts.join(' '), text);
  });

  it('gives the same ids for the same paper', () => {
    const pages = [{ page: 1, blocks: ['One text.', 'Two texts.'] }];
    assert.deepEqual(new PassageSplitter().split('p', pages), new PassageSplitter().split('p', pages));
  });
});
