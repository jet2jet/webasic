import { EventDefinitionObject } from '../Delegate.mts';
import { Public, type Accessors } from '../types/accessors.mts';
import type BaseType from '../types/BaseType.mts';
import { getCurrentContext } from './callContext.mts';
import {
  type Ctor,
  type DelegateDefinition,
  type Params,
} from './classBuilder.mts';
import { matches } from './dispatch.mts';
import { expose, shareStatic } from './members.mts';
export function classEvents(cls: new () => BaseType): {
  Const(access: Accessors, type: Ctor, key: string, value: unknown): typeof cls;
  Event(
    access: Accessors,
    key: string,
    signature: DelegateDefinition<Params, Ctor>
  ): typeof cls;
} {
  return {
    Const(access: Accessors, type: Ctor, key: string, value: unknown) {
      if (!matches(type, value)) {
        throw new TypeError('Invalid constant');
      }
      if (access === Public) {
        expose(cls, key);
        shareStatic(cls, key);
      }
      Object.defineProperty(cls, key, {
        get() {
          if (access !== Public && getCurrentContext()?.staticMe !== cls) {
            throw new TypeError('Inaccessible constant');
          }
          return value;
        },
      });
      return cls;
    },
    Event(
      access: Accessors,
      key: string,
      signature: DelegateDefinition<Params, Ctor>
    ) {
      const instances = new WeakMap<
        object,
        EventDefinitionObject<unknown[], unknown>
      >();
      Object.defineProperty(cls.prototype, key, {
        configurable: true,
        get(this: object) {
          if (access !== Public && getCurrentContext()?.staticMe !== cls) {
            throw new TypeError('Inaccessible event');
          }
          let event = instances.get(this);
          if (event == null) {
            event = new EventDefinitionObject(
              (args) => {
                if (
                  args.length !== signature.params.length ||
                  signature.params.some(([type], i) => !matches(type, args[i]))
                ) {
                  throw new TypeError('Invalid event arguments');
                }
              },
              (result) => {
                if (!matches(signature.result, result)) {
                  throw new TypeError('Invalid event result');
                }
              }
            );
            instances.set(this, event);
          }
          return event;
        },
      });
      return cls;
    },
  };
}
