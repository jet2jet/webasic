import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const InvalidCastException = exceptionClass(
  'InvalidCastException',
  SystemException
);
type InvalidCastException = InstanceType<typeof InvalidCastException>;
export default InvalidCastException;
