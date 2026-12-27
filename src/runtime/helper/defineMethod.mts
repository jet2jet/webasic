import { ERROR_FUNCTION_NOT_DEFINED } from '../../core/error/constants.mts';
import raiseError from '../../core/error/raiseError.mts';
import { Public, Protected, type Accessors } from '../types/accessors.mts';
import type BaseType from '../types/BaseType.mts';
import type Function from '../types/Function.mts';
import type { ArgsToArgNames, MapTypesToTypeDefs } from '../types/Function.mts';
import type TypeClass from '../types/TypeClass.mts';
import { getCurrentContext } from './callContext.mts';
import makeTypedFunction from './makeTypedFunction.mts';

interface MethodImpl {
  acc: Accessors;
  fn: Function<BaseType, readonly BaseType[]>;
}

export interface MethodInfo {
  impl: MethodImpl[];
  invoke(This: BaseType, args: readonly BaseType[]): BaseType;
}

export default function defineMethod<
  T extends TypeClass,
  Name extends string,
  ReturnType extends BaseType,
  Args extends readonly BaseType[],
>(
  Class: T,
  accessor: Accessors,
  name: Name,
  returnType: ReturnType,
  argTypes: Readonly<MapTypesToTypeDefs<Args>>,
  argNames: Readonly<ArgsToArgNames<Args>> | null | undefined,
  fn: NoInfer<(...args: Args) => ReturnType>
): asserts Class is T & { [P in Name]: (...args: Args) => ReturnType } {
  type TThis = T extends TypeClass<infer U> ? U : never;
  const info =
    Class._methods[name] ||
    (Class._methods[name] = {
      impl: [],
      invoke(_this, args) {
        const caller = getCurrentContext()?.me;
        for (const { acc, fn } of [...this.impl].reverse()) {
          if (
            acc !== Public &&
            !(
              caller instanceof Class &&
              (acc === Protected || caller.constructor === Class)
            )
          ) {
            continue;
          }
          const types = fn._argTypes;
          if (
            types == null ||
            (args.length === types.length &&
              types.every((type, i) => args[i] instanceof type))
          ) {
            return fn._invoke(_this, ...args);
          }
        }
        raiseError(ERROR_FUNCTION_NOT_DEFINED);
      },
    });
  const baseFn = (Class.prototype as unknown as Record<string, unknown>)[name];
  if (
    typeof baseFn !== 'function' ||
    (baseFn as unknown as Record<string, unknown>).method !== info
  ) {
    const methodFn = ((Class.prototype as unknown as Record<string, unknown>)[
      name
    ] = function (this: TThis, ...args: readonly BaseType[]): BaseType {
      return info.invoke(this, args);
    });
    (methodFn as unknown as Record<string, unknown>).method = info;
    if (typeof baseFn === 'function') {
      info.impl.push({
        acc: Public,
        fn: makeTypedFunction(
          Public,
          null,
          null,
          null,
          baseFn as (...args: readonly BaseType[]) => BaseType
        ),
      });
    }
  }
  const f = makeTypedFunction(accessor, returnType, argTypes, argNames, fn);
  info.impl.push({ acc: accessor, fn: f });
}
