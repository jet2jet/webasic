import { IList, ICloneable, IEnumerator } from './collectionInterfaces.mts';
import ArgumentOutOfRangeException from './exceptions/ArgumentOutOfRangeException.mts';
import InvalidOperationException from './exceptions/InvalidOperationException.mts';
import {
  Builtins,
  instance,
  number,
  nothing,
  anyValue,
  bool,
} from './helper/builtinMethods.mts';
import defineClassAttrs from './helper/defineClassAttrs.mts';
import { implement } from './helper/Interface.mts';
import BaseType from './types/BaseType.mts';
import BasicArray from './types/BasicArray.mts';

export class Enumerator<T> {
  private index = -1;
  private readonly items: T[];
  private readonly check: () => void;
  constructor(items: T[], check: () => void) {
    this.items = items;
    this.check = check;
  }
  get Current(): T {
    this.check();
    if (this.index < 0 || this.index >= this.items.length) {
      throw new InvalidOperationException();
    }
    return this.items[this.index]!;
  }
  MoveNext(): boolean {
    this.check();
    return ++this.index < this.items.length;
  }
  get_Current(): T {
    return this.Current;
  }
  Reset(): void {
    this.check();
    this.index = -1;
  }
}

export class ArrayList<T = unknown> extends BaseType implements Iterable<T> {
  private readonly items: T[];
  private version = 0;
  constructor(source: Iterable<T> | number = 0) {
    super();
    if (
      typeof source === 'number' &&
      (!Number.isInteger(source) || source < 0)
    ) {
      throw new ArgumentOutOfRangeException();
    }
    this.items = typeof source === 'number' ? [] : Array.from(source);
  }
  get IsReadOnly(): boolean {
    return false;
  }
  get IsFixedSize(): boolean {
    return false;
  }
  Clone(): ArrayList<T> {
    return new ArrayList(this);
  }
  get Count(): number {
    return this.items.length;
  }
  get IsSynchronized(): boolean {
    return false;
  }
  get SyncRoot(): this {
    return this;
  }
  GetEnumerator(): Enumerator<T> {
    // An enumerator is valid only for the revision it was created from.
    const version = this.version;
    return new Enumerator(this.items, () => {
      if (this.version !== version) {
        throw new InvalidOperationException();
      }
    });
  }
  *[Symbol.iterator](): IterableIterator<T> {
    const iter = this.GetEnumerator();
    while (iter.MoveNext()) {
      yield iter.Current;
    }
  }
  Add(value: T): number {
    this.version++;
    return this.items.push(value) - 1;
  }
  Clear(): void {
    this.version++;
    this.items.length = 0;
  }
  IndexOf(value: T, start = 0, count = this.Count - start): number {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(count) ||
      start < 0 ||
      start > this.Count ||
      count < 0
    ) {
      throw new ArgumentOutOfRangeException();
    }
    for (let i = start; i < Math.min(this.Count, start + count); i++) {
      const item = this.items[i];
      if (
        item === value ||
        (item instanceof BaseType &&
          value instanceof BaseType &&
          item.constructor === value.constructor &&
          item.valueOf() === value.valueOf())
      ) {
        return i;
      }
    }
    return -1;
  }
  Contains(value: T): boolean {
    return this.IndexOf(value) >= 0;
  }
  CopyTo(dest: BasicArray<T>, index: number): void {
    if (
      dest.Rank !== 1 ||
      index < dest.GetLowerBound(0) ||
      index + this.Count - 1 > dest.GetUpperBound(0)
    ) {
      throw new ArgumentOutOfRangeException();
    }
    this.items.forEach((item, i) => dest.SetValue(item, index + i));
  }
  get_Item(index: number): T {
    this.check(index);
    return this.items[index]!;
  }
  set_Item(index: number, value: T): void {
    this.check(index);
    this.items[index] = value;
    this.version++;
  }
  Insert(index: number, value: T): void {
    if (index !== this.Count) {
      this.check(index);
    }
    this.items.splice(index, 0, value);
    this.version++;
  }
  Remove(value: T): boolean {
    const i = this.IndexOf(value);
    if (i < 0) {
      return false;
    }
    this.RemoveAt(i);
    return true;
  }
  RemoveAt(index: number): void {
    this.check(index);
    this.items.splice(index, 1);
    this.version++;
  }
  private check(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.Count) {
      throw new ArgumentOutOfRangeException();
    }
  }
}
defineClassAttrs(ArrayList, 'ArrayList', BaseType);
implement(ArrayList.prototype, IList);
implement(ArrayList.prototype, ICloneable);
implement(Enumerator.prototype, IEnumerator);

new Builtins(Enumerator.prototype)
  .method('MoveNext', bool)
  .method('get_Current', anyValue)
  .method('Reset', nothing);
new Builtins(ArrayList.prototype)
  .method('Clone', instance(ArrayList))
  .method('GetEnumerator', instance(Enumerator))
  .method('Add', number, anyValue)
  .method('Clear', nothing)
  .method('IndexOf', number, anyValue)
  .method('IndexOf', number, anyValue, number)
  .method('IndexOf', number, anyValue, number, number)
  .method('Contains', bool, anyValue)
  .method('CopyTo', nothing, instance(BasicArray), number)
  .method('get_Item', anyValue, number)
  .method('set_Item', nothing, number, anyValue)
  .method('Insert', nothing, number, anyValue)
  .method('Remove', bool, anyValue)
  .method('RemoveAt', nothing, number);
