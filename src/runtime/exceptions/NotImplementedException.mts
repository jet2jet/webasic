import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const NotImplementedException = exceptionClass(
  'NotImplementedException',
  SystemException
);
type NotImplementedException = InstanceType<typeof NotImplementedException>;
export default NotImplementedException;
