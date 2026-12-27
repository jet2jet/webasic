import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const AccessViolationException = exceptionClass(
  'AccessViolationException',
  SystemException
);
type AccessViolationException = InstanceType<typeof AccessViolationException>;
export default AccessViolationException;
