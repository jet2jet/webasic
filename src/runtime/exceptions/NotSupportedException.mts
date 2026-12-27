import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const NotSupportedException = exceptionClass(
  'NotSupportedException',
  SystemException
);
type NotSupportedException = InstanceType<typeof NotSupportedException>;
export default NotSupportedException;
