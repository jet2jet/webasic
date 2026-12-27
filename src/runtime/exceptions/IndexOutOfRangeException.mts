import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const IndexOutOfRangeException = exceptionClass(
  'IndexOutOfRangeException',
  SystemException
);
type IndexOutOfRangeException = InstanceType<typeof IndexOutOfRangeException>;
export default IndexOutOfRangeException;
