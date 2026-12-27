import {
  Builtins,
  instance,
  arrayOf,
  anyValue,
  bool,
  callable,
  nothing,
} from './helper/builtinMethods.mts';
import defineClassAttrs from './helper/defineClassAttrs.mts';
import BaseType from './types/BaseType.mts';

type Handler<A extends unknown[], R> = (...args: A) => R;
export class Delegate<A extends unknown[], R> extends BaseType {
  declare static readonly Combine: {
    <A extends unknown[], R>(
      delegates: ReadonlyArray<Delegate<A, R>>
    ): Delegate<A, R>;
    <A extends unknown[], R>(
      a: Delegate<A, R>,
      b: Delegate<A, R>
    ): Delegate<A, R>;
  };
  declare readonly Combine: typeof Delegate.Combine;
  declare readonly Remove: typeof Delegate.Remove;
  readonly Target: object | null;
  readonly Method: Handler<A, R>;
  constructor(fn: Handler<A, R>);
  constructor(target: object, method: Handler<A, R> | string);
  constructor(target: object | Handler<A, R>, method?: Handler<A, R> | string) {
    super();
    const fn: unknown =
      typeof method === 'string'
        ? Reflect.get(target, method)
        : (method ?? target);
    if (typeof fn !== 'function') {
      throw new TypeError('Expected a callable handler');
    }
    this.Target = method == null ? null : target;
    this.Method = fn as Handler<A, R>;
  }
  static Remove<A extends unknown[], R>(
    a: Delegate<A, R>,
    b: Delegate<A, R>
  ): Delegate<A, R> | null {
    const list = a.GetInvocationList(),
      removed = b.GetInvocationList();
    for (let i = list.length - removed.length; i >= 0; i--) {
      if (removed.every((entry, k) => entry.Equals(list[i + k]!))) {
        list.splice(i, removed.length);
        return list.length === 0
          ? null
          : list.length === 1
            ? list[0]!
            : new MulticastDelegate(list);
      }
    }
    return a;
  }
  Equals(other: Delegate<A, R>): boolean {
    return this.Target === other.Target && this.Method === other.Method;
  }
  Invoke(...args: A): R {
    return this.Method.apply(this.Target, args);
  }
  DynamicInvoke(args: A): R {
    return this.Invoke(...args);
  }
  GetInvocationList(): Array<Delegate<A, R>> {
    return [this];
  }
}
defineClassAttrs(Delegate, 'Delegate', BaseType);

export class MulticastDelegate<A extends unknown[], R> extends Delegate<A, R> {
  private readonly list: ReadonlyArray<Delegate<A, R>>;
  constructor(handlers: ReadonlyArray<Delegate<A, R>>) {
    if (handlers.length === 0) {
      throw new TypeError('Missing delegate');
    }
    const entries = [...handlers];
    super((...args: A) => {
      for (const handler of entries.slice(0, -1)) {
        handler.Invoke(...args);
      }
      return entries[entries.length - 1]!.Invoke(...args);
    });
    this.list = entries;
  }
  override GetInvocationList(): Array<Delegate<A, R>> {
    return [...this.list];
  }
}
defineClassAttrs(MulticastDelegate, 'MulticastDelegate', Delegate);

export class EventArgs extends BaseType {
  static readonly Empty = new EventArgs();
  declare readonly Empty: EventArgs;
}
defineClassAttrs(EventArgs, 'EventArgs', BaseType);

export class EventDefinitionObject<A extends unknown[], R> {
  private handlers: Delegate<A, R> | null = null;
  private readonly validate?: (args: A) => void;
  private readonly validateResult?: (result: R) => void;
  constructor(
    validate?: (args: A) => void,
    validateResult?: (result: R) => void
  ) {
    this.validate = validate;
    this.validateResult = validateResult;
  }
  AddHandler(target: object, method: Handler<A, R>): void {
    const fn = new Delegate(target, method);
    this.handlers =
      this.handlers == null ? fn : Delegate.Combine(this.handlers, fn);
  }
  RemoveHandler(target: object, method: Handler<A, R>): void {
    if (this.handlers != null) {
      this.handlers = Delegate.Remove(
        this.handlers,
        new Delegate(target, method)
      );
    }
  }
  Invoke(...args: A): R | undefined {
    // Invocation uses a snapshot. Subscriptions changed by a handler take effect next time.
    this.validate?.(args);
    if (this.handlers == null) {
      return undefined;
    }
    const result = this.handlers.Invoke(...args);
    this.validateResult?.(result);
    return result;
  }
}

const delegate = instance(Delegate);
new Builtins(Delegate)
  .overload('Combine', delegate, [delegate, delegate], function pair<
    A extends unknown[],
    R,
  >(a: Delegate<A, R>, b: Delegate<A, R>) {
    return new MulticastDelegate([
      ...a.GetInvocationList(),
      ...b.GetInvocationList(),
    ]);
  })
  .overload('Combine', delegate, [arrayOf(delegate)], function many<
    A extends unknown[],
    R,
  >(list: ReadonlyArray<Delegate<A, R>>) {
    if (!list.length) {
      throw new TypeError('Missing delegate');
    }
    if (list.length === 1) {
      return list[0]!;
    }
    const entries: Array<Delegate<A, R>> = [];
    for (const d of list) {
      entries.push(...d.GetInvocationList());
    }
    return new MulticastDelegate(entries);
  })
  .method('Remove', (v) => v === null || delegate(v), delegate, delegate);
new Builtins(Delegate.prototype)
  .method('Equals', bool, delegate)
  .variadic('Invoke', anyValue, anyValue)
  .method('DynamicInvoke', anyValue, Array.isArray)
  .method('GetInvocationList', arrayOf(delegate));
new Builtins(MulticastDelegate.prototype).method(
  'GetInvocationList',
  arrayOf(delegate)
);
new Builtins(EventArgs).field('Empty');
new Builtins(EventDefinitionObject.prototype)
  .method('AddHandler', nothing, (v) => v != null, callable)
  .method('RemoveHandler', nothing, (v) => v != null, callable);
