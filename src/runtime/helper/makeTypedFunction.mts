import { Private, type Accessors } from '../types/accessors.mts';
import type BaseType from '../types/BaseType.mts';
import type { ArgsToArgNames, MapTypesToTypeDefs } from '../types/Function.mts';
import type Function from '../types/Function.mts';
import type TypeClass from '../types/TypeClass.mts';

export default function makeTypedFunction<
  ReturnType extends BaseType,
  Args extends readonly BaseType[],
>(
  access: Accessors | null | undefined,
  returnType: ReturnType | null | undefined,
  argTypes: Readonly<MapTypesToTypeDefs<Args>> | null | undefined,
  argNames: Readonly<ArgsToArgNames<Args>> | null | undefined,
  fn: NoInfer<(...args: Args) => ReturnType>
): Function<ReturnType, Args>;

export default function makeTypedFunction(
  access: Accessors | null | undefined,
  returnType: BaseType | null | undefined,
  argTypes: readonly TypeClass[] | null | undefined,
  argNames: readonly string[] | null | undefined,
  fn: NoInfer<(...args: BaseType[]) => BaseType>
): Function<BaseType, BaseType[]> {
  const f: Function<BaseType, BaseType[]> = {
    _access: access || Private,
    _funcAttr: [],
    _retType: returnType || null,
    _argNames: argNames || null,
    _argTypes: argTypes || null,
    _invoke(This, ...args) {
      return this._invoke2(This, args, null);
    },
    _invoke2(This, args, _argType) {
      if (
        f._argTypes != null &&
        (args.length !== f._argTypes.length ||
          f._argTypes.some((t, i) => !(args[i] instanceof t)))
      ) {
        throw new TypeError('Invalid arguments');
      }
      const r = fn.apply(This, args);

      return r;
    },
  };
  return f;
}
