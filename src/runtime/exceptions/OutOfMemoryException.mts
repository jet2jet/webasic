import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const OutOfMemoryException = exceptionClass(
  'OutOfMemoryException',
  SystemException
);
type OutOfMemoryException = InstanceType<typeof OutOfMemoryException>;
export default OutOfMemoryException;
