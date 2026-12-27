import ArgumentException from '../exceptions/ArgumentException.mts';
import ArgumentNullException from '../exceptions/ArgumentNullException.mts';
import ArgumentOutOfRangeException from '../exceptions/ArgumentOutOfRangeException.mts';
import ArrayTypeMismatchException from '../exceptions/ArrayTypeMismatchException.mts';
import IndexOutOfRangeException from '../exceptions/IndexOutOfRangeException.mts';
import NotSupportedException from '../exceptions/NotSupportedException.mts';
import defineClassAttrs from '../helper/defineClassAttrs.mts';
import { arrayMethods } from './arrayMethods.mts';
import BaseType from './BaseType.mts';
import type TypeClass from './TypeClass.mts';
import Void from './Void.mts';

// Sparse storage keeps the cost of allocation independent of the upper bounds.
export default class BasicArray<T> extends BaseType {
  declare readonly Copy: typeof BasicArray.Copy;
  declare readonly CreateInstance: typeof BasicArray.CreateInstance;
  readonly lengths: readonly number[];
  readonly bounds: readonly number[];
  private readonly cells = new Map<string, T>();
  private readonly element?: new (...args: any[]) => T;
  constructor(
    lengths: readonly number[],
    bounds: readonly number[] = lengths.map(() => 0),
    element?: new (...args: any[]) => T
  ) {
    super();
    this.element = element;

    this.lengths = [...lengths];
    this.bounds = [...bounds];
    if (lengths.length === 0 || lengths.length !== bounds.length) {
      throw new ArgumentException();
    }
    if (
      lengths.some(
        (n, i) =>
          !Number.isInteger(n) ||
          !Number.isSafeInteger(bounds[i]) ||
          n < 0 ||
          n + bounds[i]! > 2147483647
      )
    ) {
      throw new ArgumentOutOfRangeException();
    }
  }
  // Copy only populated coordinates in the intersection, even for sparse arrays.
  copyOverlap(dest: BasicArray<T>, copy: (value: T) => T): void {
    if (dest.Rank !== this.Rank) {
      throw new ArgumentException();
    }
    for (const [key, value] of this.cells) {
      const indices = key.split(',').map(Number);
      if (
        indices.every(
          (n, i) => n >= dest.GetLowerBound(i) && n <= dest.GetUpperBound(i)
        )
      ) {
        dest.SetValue(copy(value), ...indices);
      }
    }
  }
  static CreateInstance<T extends BaseType>(
    type: TypeClass<T>,
    lengths: number[],
    bounds: number[] = lengths?.map(() => 0)
  ): BasicArray<T> {
    if (type == null || lengths == null || bounds == null) {
      throw new ArgumentNullException();
    }
    if (type === Void) {
      throw new NotSupportedException();
    }
    return new BasicArray<T>(lengths, bounds, type);
  }

  static Copy<T>(src: BasicArray<T>, dest: BasicArray<T>, length: number): void;
  static Copy<T>(
    src: BasicArray<T>,
    start: number,
    dest: BasicArray<T>,
    offset: number,
    length: number
  ): void;
  static Copy<T>(
    src: BasicArray<T>,
    ...args: [BasicArray<T>, number] | [number, BasicArray<T>, number, number]
  ): void {
    const [start, dest, offset, count] =
      args.length === 2
        ? ([
            src.GetLowerBound(0),
            args[0],
            args[0].GetLowerBound(0),
            args[1],
          ] as const)
        : args;
    const from = start - src.GetLowerBound(0),
      to = offset - dest.GetLowerBound(0);
    if (
      src.Rank !== dest.Rank ||
      [from, to, count].some((n) => !Number.isSafeInteger(n) || n < 0) ||
      from + count > src.Length ||
      to + count > dest.Length
    ) {
      throw new ArgumentException();
    }
    // Reverse an overlapping copy so writes cannot destroy the next source element.
    const backwards = src === dest && to > from;
    for (let i = 0; i < count; i++) {
      const j = backwards ? count - i - 1 : i;
      const value = src.GetValue(...src.indices(from + j));
      dest.SetValue(value, ...dest.indices(to + j));
    }
  }
  get IsFixedSize(): boolean {
    return true;
  }
  GetLength(i: number): number {
    return this.GetUpperBound(i) - this.GetLowerBound(i) + 1;
  }
  Clone(): BasicArray<T> {
    const result = new BasicArray<T>(this.lengths, this.bounds, this.element);
    this.cells.forEach((v, k) => result.cells.set(k, v));
    return result;
  }
  private indices(flat: number): number[] {
    const indices: number[] = [];
    for (let i = this.Rank - 1; i >= 0; i--) {
      const size = this.lengths[i]!;
      indices[i] = this.bounds[i]! + (flat % size);
      flat = Math.floor(flat / size);
    }
    return indices;
  }
  get Rank(): number {
    return this.lengths.length;
  }
  get Length(): number {
    return this.lengths.reduce((a, b) => a * b, 1);
  }
  GetLowerBound(i: number): number {
    const b = this.bounds[i];
    if (b == null) {
      throw new IndexOutOfRangeException();
    }
    return b;
  }
  GetUpperBound(i: number): number {
    return this.GetLowerBound(i) + this.lengths[i]! - 1;
  }
  private key(indices: number[]): string {
    if (
      indices.length !== this.Rank ||
      indices.some(
        (v, i) =>
          !Number.isInteger(v) ||
          v < this.GetLowerBound(i) ||
          v > this.GetUpperBound(i)
      )
    ) {
      throw new IndexOutOfRangeException();
    }
    return indices.join(',');
  }
  GetValue(...indices: number[]): T | null {
    return this.cells.get(this.key(indices)) ?? null;
  }
  SetValue(value: T | null, ...indices: number[]): void {
    const key = this.key(indices);
    if (value == null) {
      this.cells.delete(key);
      return;
    }
    if (this.element != null && !(value instanceof this.element)) {
      throw new ArrayTypeMismatchException();
    }
    this.cells.set(key, value);
  }
}

defineClassAttrs(BasicArray, 'Array', BaseType);

arrayMethods(BasicArray);
