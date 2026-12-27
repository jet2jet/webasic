import type { Accessors } from '../types/accessors.mts';
import { Public } from '../types/accessors.mts';
import type BasicArray from '../types/BasicArray.mts';
import type { GTypeValue } from '../types/GType.mts';
import { _IsGType } from '../types/GType.mts';
import type Void from '../types/Void.mts';

export type Token = new (...args: any[]) => object;
export type ElementOf<C extends Token> = C extends StringConstructor
  ? string
  : C extends NumberConstructor
    ? number
    : C extends BooleanConstructor
      ? boolean
      : C extends typeof Void
        ? void
        : InstanceType<C>;
export class TypeArgument<T> {
  readonly type: Token;
  declare readonly element: T;
  constructor(type: Token) {
    this.type = type;
  }
  accepts(value: unknown): value is T {
    const t = this.type;
    return t === String
      ? typeof value === 'string'
      : t === Number
        ? typeof value === 'number'
        : t === Boolean
          ? typeof value === 'boolean'
          : value instanceof t;
  }
}
export function Of<C extends Token>(type: C): TypeArgument<ElementOf<C>> {
  return new TypeArgument(type);
}
export function Generic(name: string): { readonly name: string } {
  return { name };
}

export type Spec = Token | GTypeValue;
declare const placeholder: unique symbol;
type Slot = typeof placeholder;
export type Value<T> = T extends ObjectConstructor
  ? object
  : T extends Token
    ? ElementOf<T>
    : Slot;
// Substitute the same element type in arguments, properties and nested enumerators.
export type Bind<V, E> =
  V extends BasicArray<unknown>
    ? BasicArray<E>
    : V extends Slot
      ? E
      : V extends (...args: infer A) => infer R
        ? (...args: { [I in keyof A]: Bind<A[I], E> }) => Bind<R, E>
        : V extends object
          ? { [K in keyof V]: Bind<V[K], E> }
          : V;
export type Params = ReadonlyArray<readonly [Spec, string]>;
export type Args<A extends Params> = {
  -readonly [I in keyof A]: Value<A[I][0]>;
};
export interface Member {
  kind: 'method' | 'property';
  type: Spec;
  params: Params;
}
const signatures = new WeakMap<object, Map<string, Member[]>>();
export function registerSignature(
  target: object,
  key: string,
  access: Accessors,
  type: Token,
  params?: Params
): void {
  const table = signatures.get(target) ?? new Map<string, Member[]>();
  const overloads = table.get(key) ?? [];
  if (access === Public) {
    overloads.push({
      type,
      params: params ?? [],
      kind: params == null ? 'property' : 'method',
    });
  }
  table.set(key, overloads);
  signatures.set(target, table);
}
export type Contract<T extends object = object> = {
  new (): T;
  readonly interfaceName: string;
  readonly parameter?: string;
  readonly argument?: Token;
  readonly members: ReadonlyMap<string, Member>;
  Method<N extends string, R extends Spec, const P extends Params = []>(
    access: Accessors,
    result: R,
    name: N,
    params?: P | null,
    body?: null
  ): Contract<Omit<T, N> & Record<N, (...args: Args<P>) => Value<R>>>;
  Property<N extends string, R extends Spec>(
    access: Accessors,
    result: R,
    name: N,
    get?: null,
    set?: null
  ): Contract<Omit<T, N> & Readonly<Record<N, Value<R>>>>;
  Implements<B extends object>(
    base: Contract<B>
  ): Contract<T & Omit<B, keyof T>>;
  EndInterface(): Contract<T>;
  IsInstanceOfType(value: unknown): value is T;
};

// A registration belongs to a prototype or an individual closed generic instance.
// Keep it out of the instance's enumerable properties.
const implemented = new WeakMap<object, Set<Contract>>();
export const parents = new WeakMap<Contract, Contract[]>();
function remember(target: object, contract: Contract): void {
  const entries = implemented.get(target) ?? new Set<Contract>();
  if (entries.has(contract)) {
    return;
  }
  entries.add(contract);
  implemented.set(target, entries);
  for (const parent of parents.get(contract) ?? []) {
    remember(target, parent);
  }
}
export function implement(target: object, contract: Contract): void {
  if (implemented.get(target)?.has(contract)) {
    return;
  }
  const resolve = (t: Spec) => (_IsGType(t) ? contract.argument : t);
  for (const [name, required] of contract.members) {
    const { kind } = required;
    let current: object | null = target,
      desc: PropertyDescriptor | undefined;
    while (current != null && desc == null) {
      desc = Object.getOwnPropertyDescriptor(current, name);
      const declared = signatures.get(current)?.get(name);
      if (
        declared != null &&
        !declared.some(
          (m) =>
            m.kind === kind &&
            m.type === resolve(required.type) &&
            m.params.length === required.params.length &&
            m.params.every(([t], i) => t === resolve(required.params[i]![0]))
        )
      ) {
        throw new TypeError(
          'Incompatible signature for ' + contract.interfaceName + '.' + name
        );
      }
      current = Object.getPrototypeOf(current) as object | null;
    }
    if (
      desc == null ||
      (kind === 'method' && typeof desc.value !== 'function')
    ) {
      throw new TypeError('Missing ' + contract.interfaceName + '.' + name);
    }
  }
  remember(target, contract);
}
export function hasContract(contract: Contract, value: unknown): boolean {
  if (value == null || typeof value !== 'object') {
    return false;
  }
  let current: object | null = value;
  while (current != null) {
    if (implemented.get(current)?.has(contract)) {
      return true;
    }
    current = Object.getPrototypeOf(current) as object | null;
  }
  return false;
}

export function signaturesOf(
  target: object,
  key: string
): readonly Member[] | undefined {
  let current: object | null = target;
  while (current != null) {
    const entries = signatures.get(current)?.get(key);
    if (entries != null) {
      return entries;
    }
    current = Object.getPrototypeOf(current) as object | null;
  }
  return undefined;
}
