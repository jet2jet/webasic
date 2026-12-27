import type { List } from '../Collections.mts';
import type { Accessors } from '../types/accessors.mts';
import { Public } from '../types/accessors.mts';
import type { GTypeValue } from '../types/GType.mts';
import { _IsGType } from '../types/GType.mts';
import {
  Of,
  parents,
  hasContract,
  type Contract,
  type Token,
  type Spec,
  type TypeArgument,
  type Bind,
  type ElementOf,
  type Member,
  type Params,
} from './contracts.mts';
export {
  Of,
  Generic,
  TypeArgument,
  implement,
  registerSignature,
  type Token,
  type ElementOf,
  type Spec,
  type Value,
  type Bind,
  type Params,
  type Args,
  type Contract,
} from './contracts.mts';
const specializations = new WeakMap<object, WeakMap<Token, Token>>();
export function Interface(name: string): Contract;
export function Interface(
  parameters: readonly [{ name: string }],
  name: string
): Contract;
export function Interface(
  first: string | readonly [{ name: string }],
  name?: string
): Contract {
  const members = new Map<string, Member>();
  const bases: Contract[] = [];
  const token = Object.assign(
    class {
      constructor() {
        throw new TypeError('Interfaces cannot be constructed');
      }
      static [Symbol.hasInstance](value: unknown) {
        return hasContract(contract, value);
      }
    },
    {
      interfaceName: typeof first === 'string' ? first : name!,
      parameter: typeof first === 'string' ? undefined : first[0].name,
      members,
      Method(
        access: Accessors,
        type: Spec,
        key: string,
        params?: Params | null
      ) {
        if (access !== Public) {
          throw new TypeError('Interface methods must be public');
        }
        members.set(key, { kind: 'method', type, params: params ?? [] });
        return contract;
      },
      Property(access: Accessors, type: Spec, key: string) {
        if (access !== Public) {
          throw new TypeError('Interface properties must be public');
        }
        members.set(key, { kind: 'property', type, params: [] });
        return contract;
      },
      Implements(base: Contract) {
        bases.push(base);
        base.members.forEach((kind, key) => members.set(key, kind));
        return contract;
      },
      EndInterface() {
        return contract;
      },
      IsInstanceOfType(value: unknown) {
        return hasContract(contract, value);
      },
    }
  );
  const contract = token as unknown as Contract;
  parents.set(contract, bases);
  return contract;
}

declare const definition: unique symbol;
export interface OpenClass<I extends object, A extends unknown[]> {
  readonly [definition]: [I, A];
  specialize(type: TypeArgument<unknown>): Token;
}
export function ClassOf<I extends object, A extends unknown[], C extends Token>(
  base: OpenClass<I, A>,
  type: C
): new (...args: Bind<A, ElementOf<C>>) => Bind<I, ElementOf<C>>;
export function ClassOf<C extends Token>(
  base: typeof List,
  type: C
): new (source?: Iterable<ElementOf<C>> | number) => List<ElementOf<C>>;
export function ClassOf<I extends object>(
  base: Contract<I>,
  type: GTypeValue
): Contract<I>;
export function ClassOf<I extends object, C extends Token>(
  base: Contract<I>,
  type: C
): Contract<Bind<I, ElementOf<C>>>;
export function ClassOf(
  base: Contract | typeof List | OpenClass<object, unknown[]>,
  type: Spec
): Token {
  if (_IsGType(type)) {
    if ('interfaceName' in base && base.parameter === type.name) {
      return base;
    }
    throw new TypeError('Unknown generic parameter');
  }
  const cache = specializations.get(base) ?? new WeakMap<Token, Token>();
  specializations.set(base, cache);
  const saved = cache.get(type);
  if (saved != null) {
    return saved;
  }
  if (!('interfaceName' in base)) {
    const closed = base.specialize(Of(type));
    cache.set(type, closed);
    return closed;
  }
  if (base.parameter == null) {
    throw new TypeError('Not a generic interface');
  }
  const closed = Interface(base.interfaceName + '(' + type.name + ')');
  Object.defineProperty(closed, 'argument', { value: type });
  cache.set(type, closed);
  for (const parent of parents.get(base) ?? []) {
    closed.Implements(
      parent.parameter == null ? parent : ClassOf(parent, type)
    );
  }
  closed.Implements(base);
  return closed;
}
