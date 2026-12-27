import defineClassAttrs from '../helper/defineClassAttrs.mts';
import BasicArray from './arrayStorage.mts';
export default BasicArray;
// A BASIC declaration creates a typed array, while the System.Array API
// continues to describe its base class.
export class ArrayT<T> extends BasicArray<T> {
  format(element: (value: T | null) => string): string {
    const indices: number[] = [];
    const dimension = (d: number): string => {
      const parts: string[] = [];
      const end = this.GetUpperBound(d);
      for (let i = this.GetLowerBound(d); i <= end; i++) {
        indices[d] = i;
        parts.push(
          d + 1 === this.Rank
            ? element(this.GetValue(...indices))
            : dimension(d + 1)
        );
      }
      return '[' + parts.join(',') + ']';
    };
    return dimension(0);
  }
}
defineClassAttrs(ArrayT, 'ArrayT', BasicArray);
