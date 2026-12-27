import type { Accessors } from '../types/accessors.mts';
import { _IsGType } from '../types/GType.mts';
import {
  ClassOf,
  TypeArgument,
  type OpenClass,
  type Args,
  type Bind,
  type Contract,
  type Params,
  type Spec,
  type Token,
  type Value,
} from './Interface.mts';

export interface GenericBuilder<
  I extends object,
  A extends unknown[],
> extends OpenClass<I, A> {
  new <T>(type: TypeArgument<T>, ...args: Bind<A, NoInfer<T>>): Bind<I, T>;
  Constructor(
    access: Accessors,
    body: (this: I) => void
  ): GenericBuilder<I, A | []>;
  Constructor<const P extends Params>(
    access: Accessors,
    params: P,
    body: (this: I, ...args: Args<P>) => void
  ): GenericBuilder<I, A | Args<P>>;
  Method<N extends string, R extends Spec, const P extends Params>(
    access: Accessors,
    result: R,
    key: N,
    params: P,
    body: (this: I, ...args: Args<P>) => Value<R>
  ): GenericBuilder<I & Record<N, (...args: Args<P>) => Value<R>>, A>;
  Method<N extends string, R extends Spec>(
    access: Accessors,
    result: R,
    key: N,
    body: (this: I) => Value<R>
  ): GenericBuilder<I & Record<N, () => Value<R>>, A>;
  Property<N extends string, R extends Spec>(
    access: Accessors,
    result: R,
    key: N,
    get: (this: I) => Value<R>,
    set?: ((this: I, v: Value<R>) => void) | null
  ): GenericBuilder<I & Record<N, Value<R>>, A>;
  Implements(contract: Contract): GenericBuilder<I, A>;
  EndClass(): GenericBuilder<I, A>;
}

// Delay binding T until specialization, then replay the definitions on the ordinary
// class builder so access checks and overload resolution follow the same rules.
export function openClass<I extends object>(
  parameter: string,
  name: string,
  create: (name: string) => object
): GenericBuilder<I, never> {
  const definitions: Array<[string, unknown[]]> = [];
  const specializations = new WeakSet<object>();
  let sealed = false;
  function define(key: string) {
    return (...args: unknown[]) => {
      if (sealed) {
        throw new TypeError('Generic class already specialized');
      }
      definitions.push([key, args]);
      return builder;
    };
  }
  const builder = Object.assign(
    class {
      constructor(type: TypeArgument<unknown>, ...args: unknown[]) {
        if (!(type instanceof TypeArgument)) {
          throw new TypeError('Expected Of(type)');
        }
        const concrete = ClassOf(open, type.type);
        const instance = Reflect.construct(concrete, args) as object;

        return instance;
      }
      static [Symbol.hasInstance](value: object) {
        if (value == null || typeof value !== 'object') {
          return false;
        }
        return specializations.has(Object.getPrototypeOf(value) as object);
      }
    },
    {
      Constructor: define('Constructor'),
      Method: define('Method'),
      Property: define('Property'),
      Implements: define('Implements'),
      EndClass() {
        sealed = true;
        return builder;
      },
      specialize(type: TypeArgument<unknown>) {
        sealed = true;
        const concrete = create(name + '(' + type.type.name + ')');
        function resolve(v: unknown): unknown {
          if (_IsGType(v)) {
            if (v.name !== parameter) {
              throw new TypeError('Unbound parameter ' + v.name);
            }
            return type.type;
          }
          if (Array.isArray(v)) {
            return v.map(resolve);
          }
          if (
            typeof v === 'function' &&
            'parameter' in v &&
            v.parameter === parameter
          ) {
            return ClassOf(v as Contract, type.type);
          }
          return v;
        }
        for (const [key, args] of definitions) {
          const method: unknown = Reflect.get(concrete, key);
          if (typeof method !== 'function') {
            throw new TypeError(key);
          }
          Reflect.apply(method, concrete, args.map(resolve));
        }
        specializations.add((concrete as Token).prototype as object);
        return concrete as Token;
      },
    }
  );
  const open = builder as unknown as GenericBuilder<I, never>;
  return open;
}
