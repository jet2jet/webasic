import { ArrayList, Enumerator } from './ArrayList.mts';
import {
  enumerator,
  enumerable,
  collection,
  list,
} from './collectionInterfaces.mts';
import ArgumentNullException from './exceptions/ArgumentNullException.mts';
import {
  Builtins,
  instance,
  number,
  nothing,
  anyValue,
} from './helper/builtinMethods.mts';
import defineClassAttrs from './helper/defineClassAttrs.mts';
import { ClassOf, implement, TypeArgument } from './helper/Interface.mts';

export {
  IList,
  ICollection,
  IEnumerable,
  IEnumerator,
  ICloneable,
} from './collectionInterfaces.mts';
export { ArrayList } from './ArrayList.mts';
type Source<T> = Iterable<T> | number;
export class List<T> extends ArrayList<T> {
  readonly elementType?: TypeArgument<T>;
  constructor(source?: Source<T>);
  constructor(type: TypeArgument<T>, source?: Source<NoInfer<T>>);
  constructor(first: Source<T> | TypeArgument<T> = 0, source: Source<T> = 0) {
    const type = first instanceof TypeArgument ? first : undefined;
    const initial = first instanceof TypeArgument ? source : first;
    super(typeof initial === 'number' ? initial : 0);
    this.elementType = type;
    implement(this, type == null ? list : ClassOf(list, type.type));
    if (typeof initial !== 'number') {
      this.AddRange(initial);
    }
  }
  static specialize<U>(
    type: TypeArgument<U>
  ): new (source?: Source<U>) => List<U> {
    return class extends List<U> {
      constructor(source?: Source<U>) {
        super(type, source);
      }
      static [Symbol.hasInstance](value: unknown): boolean {
        return value instanceof List && value.elementType?.type === type.type;
      }
    };
  }
  override GetEnumerator(): Enumerator<T> {
    const iter = super.GetEnumerator();
    implement(
      iter,
      this.elementType == null
        ? enumerator
        : ClassOf(enumerator, this.elementType.type)
    );
    return iter;
  }
  override Add(value: T): number {
    this.validate(value);
    return super.Add(value);
  }
  override Insert(index: number, value: T): void {
    this.validate(value);
    super.Insert(index, value);
  }
  override set_Item(index: number, value: T): void {
    this.validate(value);
    super.set_Item(index, value);
  }
  override Clone(): List<T> {
    return this.elementType == null
      ? new List(this)
      : new List(this.elementType, this);
  }
  AddRange(values: Iterable<T>): void {
    if (values == null) {
      throw new ArgumentNullException();
    }
    // Materialize before mutating to allow self-addition and reject mixed ranges atomically.
    const items = Array.from(values);
    items.forEach((v) => this.validate(v));
    for (const value of items) {
      super.Add(value);
    }
  }
  private validate(value: T): void {
    if (this.elementType != null && !this.elementType.accepts(value)) {
      throw new TypeError('Invalid list element');
    }
  }
}
defineClassAttrs(List, 'List', ArrayList);
export const Generic = {
  List,
  IEnumerator: enumerator,
  IEnumerable: enumerable,
  ICollection: collection,
  IList: list,
};

new Builtins(List.prototype)
  .method('GetEnumerator', instance(Enumerator))
  .method('Clone', instance(List))
  .method('Add', number, anyValue)
  .method('Insert', nothing, number, anyValue)
  .method('set_Item', nothing, number, anyValue)
  .method(
    'AddRange',
    nothing,
    (v) =>
      v == null ||
      typeof (v as Iterable<unknown>)[Symbol.iterator] === 'function'
  );
