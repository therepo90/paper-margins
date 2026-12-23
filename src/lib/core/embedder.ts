import { Text } from './text.ts';

/** Turns a text into a vector; similar texts get similar vectors. A real model would sit behind the same interface. */
export interface Embedder {
  embed(text: string): Float32Array;
}

/**
 * Stand-in for an embedding model: hashes words and their three-letter pieces into a vector. It knows spelling
 * ("sleep" is close to "sleeping"), not meaning ("nap" is far from "sleep").
 */
export class HashEmbedder implements Embedder {
  private static readonly PIECE = 3;

  public constructor(private readonly dimensions = 512) {}

  public embed(text: string): Float32Array {
    const vector = new Float32Array(this.dimensions);
    for (const term of Text.terms(text)) {
      this.add(vector, term, 1);
      const padded = `^${term}$`;
      for (let i = 0; i + HashEmbedder.PIECE <= padded.length; i++) this.add(vector, padded.slice(i, i + HashEmbedder.PIECE), 0.5);
    }
    const length = Math.hypot(...vector);
    return length ? vector.map((v) => v / length) : vector;
  }

  /** Vectors have length 1, so the dot product is the cosine similarity. */
  public static similarity(a: Float32Array, b: Float32Array): number {
    return a.reduce((sum, v, i) => sum + v * (b[i] ?? 0), 0);
  }

  private add(vector: Float32Array, token: string, weight: number): void {
    let hash = 2166136261; // FNV-1a
    for (const char of token) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
    const slot = (hash >>> 0) % this.dimensions;
    vector[slot] = (vector[slot] ?? 0) + weight;
  }
}
