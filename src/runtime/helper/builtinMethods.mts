import { expose, shareStatic } from './members.mts';

export type Check = (value: unknown) => boolean;
export const anyValue: Check = () => true;
export const number: Check = (v) => typeof v === 'number';
export const text: Check = (v) => typeof v === 'string';
export const bool: Check = (v) => typeof v === 'boolean';
export const nothing: Check = (v) => v === undefined;
export const callable: Check = (v) => typeof v === 'function';
export function instance(
  type: abstract new (...args: never[]) => object
): Check {
  return (v) => v instanceof type;
}
export function arrayOf(check: Check): Check {
  return (v) => Array.isArray(v) && Array.from(v as unknown[]).every(check);
}
interface Signature {
  params: Check[];
  rest?: Check;
  result: Check;
  body?(this: void, ...args: never[]): unknown;
}

// Attach contracts to ordinary JS classes without replacing their constructor identity.
// Overloads can provide separate bodies or share the original implementation.
export class Builtins<T extends object> {
  private readonly target: T;
  private readonly signatures = new Map<string, Signature[]>();
  constructor(target: T) {
    this.target = target;
  }
  method(key: keyof T & string, result: Check, ...params: Check[]): this {
    return this.register(key, { params, result });
  }
  overload(
    key: keyof T & string,
    result: Check,
    params: Check[],
    body: (...args: never[]) => unknown
  ): this {
    return this.register(key, { params, result, body });
  }
  optional(
    key: keyof T & string,
    result: Check,
    required: Check[],
    ...optional: Check[]
  ): this {
    for (let n = 0; n <= optional.length; n++) {
      this.method(
        key,
        result,
        ...required,
        ...optional
          .slice(0, n)
          .map((check) => (v: unknown) => v === undefined || check(v))
      );
    }
    return this;
  }
  variadic(
    key: keyof T & string,
    result: Check,
    rest: Check,
    ...params: Check[]
  ): this {
    return this.register(key, { params, rest, result });
  }
  field(key: keyof T & string): this {
    expose(this.target, key);
    if (typeof this.target === 'function') {
      shareStatic(this.target, key);
    }
    return this;
  }
  private register(key: string, signature: Signature): this {
    const existing = this.signatures.get(key);
    if (existing) {
      existing.push(signature);
      return this;
    }
    const choices = [signature];
    this.signatures.set(key, choices);
    const original: unknown = Reflect.get(this.target, key);
    if (typeof original !== 'function' && signature.body == null) {
      throw new TypeError('Missing method ' + key);
    }
    const checked = function (this: object, ...args: unknown[]) {
      const selected = choices.find(
        ({ params, rest }) =>
          (rest
            ? args.length >= params.length
            : args.length === params.length) &&
          params.every((check, i) => check(args[i])) &&
          (!rest || args.slice(params.length).every(rest))
      );
      if (!selected) {
        throw new TypeError('Overload resolution failed for ' + key);
      }
      const body = selected.body ?? original;
      if (typeof body !== 'function') {
        throw new TypeError('Missing implementation ' + key);
      }
      const value: unknown = Reflect.apply(body, this, args);
      if (!selected.result(value)) {
        throw new TypeError('Invalid return type for ' + key);
      }
      return value;
    };
    Object.defineProperty(checked, 'length', {
      value:
        typeof original === 'function'
          ? original.length
          : signature.params.length,
    });
    Object.defineProperty(this.target, key, {
      value: checked,
      configurable: true,
      writable: true,
    });
    this.field(key as keyof T & string);
    return this;
  }
}
