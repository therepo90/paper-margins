import type { PageText } from '../core/paper.models.ts';

export class PdfError extends Error {}

/** Reads the text of a PDF in the browser; the file never leaves the computer. */
export class PdfReader {
  private static readonly MAX_BYTES = 20 * 1024 * 1024;
  private static readonly MAX_PAGES = 60;
  /** A gap larger than this many line heights starts a new block. */
  private static readonly BLOCK_GAP = 1.6;

  public static async read(file: File): Promise<PageText[]> {
    if (file.size > PdfReader.MAX_BYTES) throw new PdfError('The file is larger than 20 MB.');
    const data = new Uint8Array(await file.arrayBuffer());
    if (new TextDecoder().decode(data.subarray(0, 5)) !== '%PDF-') throw new PdfError('This is not a PDF file.');
    // loaded only when somebody opens a PDF
    const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const task = pdfjs.getDocument({ data });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > PdfReader.MAX_PAGES) throw new PdfError('The PDF has more than 60 pages.');
      const pages: PageText[] = [];
      for (let page = 1; page <= pdf.numPages; page++) {
        const { items } = await (await pdf.getPage(page)).getTextContent();
        pages.push({ page, blocks: PdfReader.blocks(items.flatMap((i) => ('str' in i ? [{ text: i.str, y: i.transform[5] as number, height: i.height, endsLine: i.hasEOL }] : []))) });
      }
      if (!pages.some((p) => p.blocks.length)) throw new PdfError('No text found. Scanned PDFs are not supported.');
      return pages;
    } catch (err) {
      throw err instanceof PdfError ? err : new PdfError('This PDF cannot be read.');
    } finally {
      await task.destroy();
    }
  }

  private static blocks(items: { text: string; y: number; height: number; endsLine: boolean }[]): string[] {
    const blocks: string[] = [];
    let block = '';
    let lastY: number | null = null;
    for (const { text, y, height, endsLine } of items) {
      if (text.trim() && lastY !== null && Math.abs(lastY - y) > (height || 10) * PdfReader.BLOCK_GAP) {
        blocks.push(block);
        block = '';
      }
      if (text.trim()) lastY = y;
      // a word cut at the end of a line is joined again
      if (endsLine) block = (block + text).endsWith('-') ? (block + text).slice(0, -1) : `${block}${text} `;
      else block += text;
    }
    return [...blocks, block].map((b) => b.trim()).filter(Boolean);
  }
}
