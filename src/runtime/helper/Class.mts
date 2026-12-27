import { Public, type Accessors } from '../types/accessors.mts';
import BaseType from '../types/BaseType.mts';
import RuntimeType from '../types/Type.mts';
import {
  Reference,
  type Builder,
  type Entry,
  type Parent,
  type Ctor,
  type Params,
} from './classBuilder.mts';
import { classEvents } from './classEvents.mts';
import { defineClassAttrsWithTypeObject } from './defineClassAttrs.mts';
import { matches, dispatch } from './dispatch.mts';
import { registerSignature, implement, type Contract } from './Interface.mts';
import { expose } from './members.mts';
import { openClass, type GenericBuilder } from './openClass.mts';

export {
  ConstructorArg,
  ParentCtorArgs,
  DefDelegate,
} from './classBuilder.mts';
export default function Class<I extends object = object>(
  name: string
): Builder<I & BaseType, never>;
export default function Class<I extends object = object>(
  parameters: readonly [{ name: string }],
  name: string
): GenericBuilder<I, never>;
export default function Class<I extends object = object>(
  first: string | readonly [{ name: string }],
  label?: string
): Builder<I & BaseType, never> | GenericBuilder<I, never> {
  if (typeof first !== 'string') {
    return openClass<I>(first[0].name, label!, (n) => Class(n));
  }
  const name = first;
  let base: Ctor = BaseType;
  const constructors: Entry[] = [];
  const contracts = new Set<Contract>();
  function Definition(...args: unknown[]): object {
    if (new.target == null) {
      throw new TypeError('Use new');
    }
    for (const contract of contracts) {
      implement(cls.prototype as BaseType, contract);
    }
    const entry = select(constructors, args, new.target !== Definition);
    const forwarded =
      entry.parent?.values.map((v) => {
        if (!(v instanceof Reference)) {
          return v;
        }
        const i = entry.params.findIndex(([, key]) => key === v.name);
        if (i < 0) {
          throw new TypeError('Unknown argument ' + v.name);
        }
        return args[i];
      }) ?? [];
    const self = Reflect.construct(base, forwarded, new.target) as object;
    invoke(entry, self, args);
    return self;
  }
  const cls = Definition as unknown as new () => BaseType;
  Object.setPrototypeOf(cls.prototype, BaseType.prototype);
  defineClassAttrsWithTypeObject(new RuntimeType(name), cls, name);
  const { select, invoke, register, methods, statics } = dispatch(cls, name);
  return Object.assign(cls, {
    ...classEvents(cls),
    Implements(contract: Contract) {
      contracts.add(contract);
      return cls;
    },
    EndClass() {
      for (const contract of contracts) {
        implement(cls.prototype, contract);
      }
      return cls;
    },
    Property(
      access: Accessors,
      type: Ctor,
      key: string,
      get: Entry['body'],
      set?: Entry['body'] | null,
      nullable = false
    ) {
      if (access === Public) {
        expose(cls.prototype, key);
      }
      registerSignature(cls.prototype, key, access, type);
      const getter: Entry = { access, params: [], body: get };
      const setter: Entry | undefined =
        set == null
          ? undefined
          : { access, params: [[type, 'value']], body: set };
      Object.defineProperty(cls.prototype, key, {
        get(this: object) {
          const value = invoke(select([getter], []), this, []);
          if (!(nullable && value === null) && !matches(type, value)) {
            throw new TypeError('Invalid property value');
          }
          return value;
        },
        set:
          setter == null
            ? undefined
            : function (this: object, value: unknown) {
                invoke(select([setter], [value]), this, [value]);
              },
      });
      return cls;
    },
    StaticMethod(
      access: Accessors,
      result: Ctor,
      key: string,
      params: Params | Entry['body'],
      body?: Entry['body']
    ) {
      return register(cls, statics, access, result, key, params, body);
    },
    Inherits(parent: Ctor) {
      base = parent;
      Object.setPrototypeOf(cls.prototype, parent.prototype as object);
      if (parent._isClassDef) {
        cls._inheritance.push({ defClass: parent as typeof cls });
      }
      return cls;
    },
    Constructor(
      access: Accessors,
      params: Params | Entry['body'],
      body?: Entry['body'] | Parent,
      parent?: Parent
    ) {
      const entry =
        typeof params === 'function'
          ? {
              access,
              params: [],
              body: params,
              parent: body as Parent | undefined,
            }
          : { access, params, body: body as Entry['body'], parent };
      if (entry.parent != null && entry.parent.base !== base) {
        throw new TypeError('Invalid parent');
      }
      registerSignature(cls, 'constructor', access, cls, entry.params);
      constructors.push(entry);
      return cls;
    },
    Method(
      access: Accessors,
      result: Ctor,
      key: string,
      params: Params | Entry['body'],
      body?: Entry['body']
    ) {
      return register(
        cls.prototype,
        methods,
        access,
        result,
        key,
        params,
        body
      );
    },
  }) as unknown as Builder<I & BaseType, never>;
}
export { Class };
