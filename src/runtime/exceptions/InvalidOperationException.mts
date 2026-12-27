import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const InvalidOperationException = exceptionClass(
  'InvalidOperationException',
  SystemException
);
type InvalidOperationException = InstanceType<typeof InvalidOperationException>;
export default InvalidOperationException;
