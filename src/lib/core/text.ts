/** Splitting text with Intl.Segmenter, so abbreviations and languages are the platform's problem. */
export class Text {
  private static readonly SENTENCES = new Intl.Segmenter('en', { granularity: 'sentence' });
  private static readonly WORDS = new Intl.Segmenter('en', { granularity: 'word' });
  private static readonly STOP_WORDS = new Set(
    'a an and are as at be by did do does for from had has have how in is it its of on or that the their they this to was we were what when which who why with'.split(' '),
  );

  public static sentences(text: string): string[] {
    return [...Text.SENTENCES.segment(text)].map((s) => s.segment.trim()).filter(Boolean);
  }

  /** Lower-case words without the ones that carry no meaning. */
  public static terms(text: string): string[] {
    return [...Text.WORDS.segment(text.toLowerCase())].filter((s) => s.isWordLike && !Text.STOP_WORDS.has(s.segment)).map((s) => s.segment);
  }
}
