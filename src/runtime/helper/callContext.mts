import type BaseType from '../types/BaseType.mts';
import type TypeClass from '../types/TypeClass.mts';

export interface CallContext {
  me: BaseType | null;
  staticMe: TypeClass | null;
  parent: CallContext | null;
}

let _current: CallContext | null;

export function getCurrentContext(): CallContext | null {
  return _current;
}

export function pushContext(
  me: BaseType | null,
  staticMe: TypeClass | null
): void {
  const c: CallContext = {
    me,
    staticMe,
    parent: _current,
  };
  _current = c;
}

export function popContext(): void {
  if (_current) {
    _current = _current.parent;
  }
}
