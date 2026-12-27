import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const MulticastNotSupportedException = exceptionClass(
  'MulticastNotSupportedException',
  SystemException
);
type MulticastNotSupportedException = InstanceType<
  typeof MulticastNotSupportedException
>;
export default MulticastNotSupportedException;
