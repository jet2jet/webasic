import { ERROR_SET_NOT_SUPPORTED } from '../../core/error/constants.mts';
import raiseError from '../../core/error/raiseError.mts';

export function _setUnwritableProperty<T extends object, K extends keyof T>(
  obj: T,
  name: K,
  value: T[K]
): void {
  if (typeof Object.defineProperty !== 'undefined') {
    Object.defineProperty(obj, name, {
      // writable: false,
      get: function get() {
        return value;
      },
      set: function set() {
        raiseError(ERROR_SET_NOT_SUPPORTED, 'Not writable');
      },
      enumerable: true,
      configurable: false,
    });
  } else {
    obj[name] = value;
  }
}

// writable: yes, enumerable: no
export function _setInternalProperty<T extends object, K extends keyof T>(
  obj: T,
  name: K,
  value: T[K]
): void {
  if (Object.defineProperty != null) {
    Object.defineProperty(obj, name, {
      writable: true,
      value,
      enumerable: false,
      configurable: false,
    });
  } else {
    obj[name] = value;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
export function _hideFunction(fn: Function, name: string, argText = ''): void {
  const tts = function toString(): string {
    return 'function toString() {\n    [native code]\n}';
  };
  tts.toString = tts;
  if (name === 'toString') {
    fn.toString = tts;
  } else {
    const s = 'function ' + name + '(' + argText + ') {\n    [native code]\n}';
    const ts = function toString(): string {
      return s;
    };
    ts.toString = tts;
    fn.toString = ts;
  }
}
