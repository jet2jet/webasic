import {
  _hideFunction,
  _setUnwritableProperty,
} from '../helper/defineProperty.mts';

interface GType {
  isGenericParam: boolean;
  name: string;
  toString(): string;
}

export type { GType as GTypeValue };

function GType(name: string): GType {
  const ret: GType = {} as unknown as GType;
  _setUnwritableProperty(ret, 'isGenericParam', true);
  _setUnwritableProperty(ret, 'name', name);
  _setUnwritableProperty(ret, 'toString', function toString() {
    return '[GenericType ' + name + ']';
  });
  // eslint-disable-next-line @typescript-eslint/unbound-method
  _hideFunction(ret.toString, 'toString', '');
  return ret;
}

export default GType;

export function _IsGType(gtype: unknown): gtype is GType {
  return (
    typeof gtype === 'object' &&
    gtype != null &&
    'isGenericParam' in gtype &&
    gtype.isGenericParam === true
  );
}
