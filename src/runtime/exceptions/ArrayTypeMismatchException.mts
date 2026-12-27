import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const ArrayTypeMismatchException = exceptionClass(
  'ArrayTypeMismatchException',
  SystemException
);
type ArrayTypeMismatchException = InstanceType<
  typeof ArrayTypeMismatchException
>;
export default ArrayTypeMismatchException;
