import {
  Builtins,
  instance,
  number,
  text,
  bool,
} from '../helper/builtinMethods.mts';
import defineClassAttrs from '../helper/defineClassAttrs.mts';
import BaseType from './BaseType.mts';
export default class String extends BaseType<typeof String> {
  declare readonly Compare: typeof String.Compare;
  public readonly ['.$ctorArgs'] = [[]];

  private readonly _text: string;

  constructor();
  constructor(val: string);
  constructor(val: String);
  constructor(val: String, count: number);

  constructor(arg1?: string | String, arg2?: number) {
    super();
    if (
      arguments.length > 2 ||
      (arg1 !== undefined &&
        typeof arg1 !== 'string' &&
        !(arg1 instanceof String)) ||
      (arg2 !== undefined &&
        (!(arg1 instanceof String) || !Number.isInteger(arg2)))
    ) {
      throw new TypeError('Invalid String constructor');
    }
    if (typeof arg1 === 'undefined') {
      this._text = '';
    } else if (typeof arg1 === 'string') {
      this._text = arg1;
    } else {
      if (typeof arg2 === 'number') {
        if (arg2 < 0) {
          throw new Error();
        }
        this._text = arg1._text.repeat(arg2);
      } else {
        this._text = arg1._text;
      }
    }
  }

  public override toString(): string {
    return this._text;
  }
  public valueOf(): string {
    return this._text;
  }
  get Length(): number {
    return this._text.length;
  }
  get length(): number {
    return this.Length;
  }
  get _value(): string {
    return this._text;
  }
  Clone(): String {
    return new String(this);
  }
  static Compare(a: String, b: String, ignoreCase = false): number {
    const left = ignoreCase ? a._text.toLowerCase() : a._text;
    const right = ignoreCase ? b._text.toLowerCase() : b._text;
    return left === right ? 0 : left < right ? -1 : 1;
  }
}
defineClassAttrs(String, 'String', BaseType);

const string = instance(String);
new Builtins(String)
  .method('Compare', number, string, string)
  .method('Compare', number, string, string, bool);
new Builtins(String.prototype)
  .field('Length')
  .method('Clone', string)
  .method('toString', text)
  .method('valueOf', text);
