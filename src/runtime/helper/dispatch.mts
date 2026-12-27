import { Public, Protected, type Accessors } from '../types/accessors.mts';
import type BaseType from '../types/BaseType.mts';
import Void from '../types/Void.mts';
import { getCurrentContext, popContext, pushContext } from './callContext.mts';
import type { Ctor, Entry, Params } from './classBuilder.mts';
import { registerSignature } from './Interface.mts';
import { expose, shareStatic } from './members.mts';

export function matches(t: Ctor, v: unknown): boolean {
  if (t === Void) {
    return v === undefined;
  }
  return t === String
    ? typeof v === 'string'
    : t === Number
      ? typeof v === 'number'
      : t === Boolean
        ? typeof v === 'boolean'
        : v instanceof t;
}
export function dispatch(
  cls: new () => BaseType,
  name: string
): {
  select(
    this: void,
    entries: Entry[],
    args: unknown[],
    derived?: boolean
  ): Entry;
  invoke(this: void, entry: Entry, self: object, args: unknown[]): unknown;
  methods: Map<string, Entry[]>;
  statics: Map<string, Entry[]>;
  register(
    this: void,
    target: object,
    table: Map<string, Entry[]>,
    access: Accessors,
    result: Ctor,
    key: string,
    params: Params | Entry['body'],
    body?: Entry['body']
  ): typeof cls;
} {
  function applicable(entries: Entry[], args: unknown[], derived = false) {
    const caller = getCurrentContext()?.staticMe;
    return entries.filter(
      (e) =>
        (e.access === Public ||
          caller === cls ||
          (e.access === Protected &&
            (derived || caller?.prototype instanceof cls))) &&
        e.params.length === args.length &&
        e.params.every(([t], i) => matches(t, args[i]))
    );
  }
  function select(entries: Entry[], args: unknown[], derived = false): Entry {
    const choices = applicable(entries, args, derived);
    // A derived parameter wins over its base regardless of registration order.
    const best = choices.filter((e) =>
      choices.every((other) =>
        e.params.every(
          ([t], i) =>
            t === other.params[i]![0] ||
            t.prototype instanceof other.params[i]![0]
        )
      )
    );
    if (best.length !== 1) {
      throw new TypeError('Overload resolution failed for ' + name);
    }
    return best[0]!;
  }
  function invoke(entry: Entry, self: object, args: unknown[]): unknown {
    pushContext(self as BaseType, cls);
    try {
      return entry.body.apply(self, args);
    } finally {
      popContext();
    }
  }
  const methods = new Map<string, Entry[]>();
  const statics = new Map<string, Entry[]>();
  function register(
    target: object,
    table: Map<string, Entry[]>,
    access: Accessors,
    result: Ctor,
    key: string,
    params: Params | Entry['body'],
    body?: Entry['body']
  ) {
    const entries = table.get(key) ?? [];
    entries.push(
      typeof params === 'function'
        ? { access, result, params: [], body: params }
        : { access, result, params, body: body! }
    );
    table.set(key, entries);
    registerSignature(
      target,
      key,
      access,
      result,
      typeof params === 'function' ? [] : params
    );
    if (access === Public) {
      expose(target, key);
      if (target === cls) {
        shareStatic(cls, key);
      }
    }
    Object.defineProperty(target, key, {
      configurable: true,
      value: function (this: object, ...args: unknown[]) {
        let candidates = entries;

        const shared = table === methods ? statics.get(key) : undefined;
        if (shared) {
          const local = applicable(entries, args);
          const other = applicable(shared, args);
          const exact = (e: Entry) =>
            e.params.every(([type], i) => {
              const arg = args[i];
              return (
                typeof arg !== 'object' ||
                arg == null ||
                Object.getPrototypeOf(arg) === type.prototype
              );
            });
          if (
            other.length &&
            (!local.length || (!local.some(exact) && other.some(exact)))
          ) {
            candidates = other;
          }
        }
        const entry = select(candidates, args);
        const value = invoke(entry, candidates === entries ? this : cls, args);
        if (!matches(entry.result!, value)) {
          throw new TypeError('Invalid return type');
        }
        return value;
      },
    });
    return cls;
  }
  return { select, invoke, register, methods, statics };
}
