// internal use

import type { Accessors } from './accessors.mts';
import type { Attribute } from './attributes.mts';
import type BaseType from './BaseType.mts';
import type TypeClass from './TypeClass.mts';

export type ArgsToArgNames<Args extends readonly any[]> =
  Args extends readonly []
    ? []
    : Args extends readonly [any, ...infer A extends readonly any[]]
      ? [string, ...ArgsToArgNames<A>]
      : string[];

export type MapTypesToTypeDefs<Types extends readonly BaseType[]> =
  Types extends readonly []
    ? []
    : Types extends readonly [
          infer T extends BaseType,
          ...infer Rest extends readonly BaseType[],
        ]
      ? [TypeClass<T>, ...MapTypesToTypeDefs<Rest>]
      : Types extends ReadonlyArray<infer T extends BaseType>
        ? Array<TypeClass<T>>
        : never;

// @internal
export default interface Function<
  ReturnType extends BaseType,
  Args extends readonly BaseType[],
> {
  _access: Accessors;
  _funcAttr: readonly Attribute[];
  _retType: ReturnType | null;
  _argNames: Readonly<ArgsToArgNames<Args>> | null;
  _argTypes: Readonly<MapTypesToTypeDefs<Args>> | null;

  _invoke(This: BaseType, ...args: Args): ReturnType;
  _invoke2(
    This: BaseType,
    args: Args,
    argType: MapTypesToTypeDefs<Args> | null
  ): ReturnType;
}
