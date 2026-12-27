import {
  Builtins,
  instance,
  callable,
  number,
  arrayOf,
  nothing,
  anyValue,
} from '../helper/builtinMethods.mts';
import type ArrayStorage from './arrayStorage.mts';
export function arrayMethods(BasicArray: typeof ArrayStorage): void {
  const array = instance(BasicArray);
  new Builtins(BasicArray)
    .method('CreateInstance', array, callable, arrayOf(number))
    .method('CreateInstance', array, callable, arrayOf(number), arrayOf(number))
    .method('Copy', nothing, array, array, number)
    .method('Copy', nothing, array, number, array, number, number);
  new Builtins(BasicArray.prototype)
    .method('Clone', array)
    .method('GetLength', number, number)
    .method('GetLowerBound', number, number)
    .method('GetUpperBound', number, number)
    .variadic('GetValue', anyValue, number, number)
    .variadic('SetValue', nothing, number, anyValue, number);
}
