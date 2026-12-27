import { type EventDefinitionObject } from '../Delegate.mts';
import { Public, type Accessors } from '../types/accessors.mts';
import type Type from '../types/Type.mts';
import type Void from '../types/Void.mts';
import { type Contract } from './Interface.mts';

export type Ctor = new (...args: any[]) => object;
export type Params = ReadonlyArray<readonly [Ctor, string]>;
type Value<C extends Ctor> = C extends typeof Void
  ? void
  : C extends StringConstructor
    ? string
    : C extends NumberConstructor
      ? number
      : C extends BooleanConstructor
        ? boolean
        : InstanceType<C>;
type Args<P extends Params> = { -readonly [K in keyof P]: Value<P[K][0]> };
export type Parent = { base: Ctor; values: readonly unknown[] };
export class Reference {
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
}
export function ConstructorArg(name: string): Reference {
  return new Reference(name);
}
export function ParentCtorArgs(base: Ctor, values: readonly unknown[]): Parent {
  return { base, values };
}

// Rebuild every constructor signature when a member is added.
type Signatures<I, A> = (
  A extends unknown[] ? (c: new (...args: A) => I) => void : never
) extends (c: infer C) => void
  ? C
  : never;
// Instance data shadows static data, while callable signatures form an overload set.
type InstanceView<I, S> = I &
  Pick<S, Exclude<keyof S, keyof I>> & {
    [
      K in keyof I & keyof S as I[K] extends (...args: never[]) => unknown
        ? S[K] extends (...args: never[]) => unknown
          ? K
          : never
        : never
    ]: S[K];
  };
export type Builder<I, A, S = unknown> = S &
  Signatures<InstanceView<I, S>, A> & {
    readonly prototype: InstanceView<I, S>;
    GetType(): Type;
    Implements(contract: Contract): Builder<I, A, S>;
    Inherits<B extends Ctor>(base: B): Builder<I & InstanceType<B>, A, S>;
    Constructor(
      access: Accessors,
      body: (this: InstanceView<I, S>) => void,
      parent?: Parent
    ): Builder<I, A | [], S>;
    Constructor<const P extends Params>(
      access: Accessors,
      params: P,
      body: (this: InstanceView<I, S>, ...args: Args<P>) => void,
      parent?: Parent
    ): Builder<I, A | Args<P>, S>;
    Method<N extends string, R extends Ctor, const P extends Params>(
      access: Accessors,
      result: R,
      name: N,
      params: P,
      body: (this: InstanceView<I, S>, ...args: Args<P>) => Value<R>
    ): Builder<I & Record<N, (...args: Args<P>) => Value<R>>, A, S>;
    Method<N extends string, R extends Ctor>(
      access: Accessors,
      result: R,
      name: N,
      body: (this: InstanceView<I, S>) => Value<R>
    ): Builder<I & Record<N, () => Value<R>>, A, S>;

    Property<N extends string, R extends Ctor>(
      access: Accessors,
      type: R,
      name: N,
      get: (this: I) => Value<R> | null,
      set: null,
      nullable: true
    ): Builder<I & Readonly<Record<N, Value<R> | null>>, A, S>;
    Property<N extends string, R extends Ctor>(
      access: Accessors,
      type: R,
      name: N,
      get: (this: I) => Value<R>,
      set?: null
    ): Builder<I & Readonly<Record<N, Value<R>>>, A, S>;
    Property<N extends string, R extends Ctor>(
      access: Accessors,
      type: R,
      name: N,
      get: (this: I) => Value<R>,
      set: (this: I, value: Value<R>) => void
    ): Builder<I & Record<N, Value<R>>, A, S>;
    StaticMethod<N extends string, R extends Ctor, const P extends Params>(
      access: Accessors,
      result: R,
      name: N,
      params: P,
      body: (this: S, ...args: Args<P>) => Value<R>
    ): Builder<I, A, S & Record<N, (...args: Args<P>) => Value<R>>>;
    StaticMethod<N extends string, R extends Ctor>(
      access: Accessors,
      result: R,
      name: N,
      body: (this: S) => Value<R>
    ): Builder<I, A, S & Record<N, () => Value<R>>>;
    Event<N extends string, R extends Ctor, const P extends Params>(
      access: Accessors,
      name: N,
      signature: DelegateDefinition<P, R>
    ): Builder<I & Record<N, EventDefinitionObject<Args<P>, Value<R>>>, A, S>;
    Const<N extends string, T extends Ctor>(
      access: Accessors,
      type: T,
      name: N,
      value: Value<T>
    ): Builder<I, A, S & Readonly<Record<N, Value<T>>>>;
    EndClass(): Builder<I, A, S>;
  };
export interface DelegateDefinition<P extends Params, R extends Ctor> {
  readonly name: string;
  readonly params: P;
  readonly result: R;
}
export function DefDelegate<R extends Ctor, const P extends Params = []>(
  access: Accessors,
  result: R,
  name: string,
  params?: P
): DelegateDefinition<P, R> {
  if (access !== Public) {
    throw new TypeError('Expected public delegate');
  }
  return { name, result, params: params ?? ([] as unknown as P) };
}
export interface Entry {
  access: Accessors;
  params: Params;
  body(this: object, ...args: unknown[]): unknown;
  parent?: Parent;
  result?: Ctor;
}
