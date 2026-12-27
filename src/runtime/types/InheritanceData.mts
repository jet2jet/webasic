import type { GTypeValue } from './GType.mts';
import type TypeClass from './TypeClass.mts';

export default interface InheritanceData {
  defClass: TypeClass | GTypeValue;
  parentCtorArgs?: [] | null;
}
