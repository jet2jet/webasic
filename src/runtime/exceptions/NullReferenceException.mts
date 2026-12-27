import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const NullReferenceException = exceptionClass(
  'NullReferenceException',
  SystemException
);
type NullReferenceException = InstanceType<typeof NullReferenceException>;
export default NullReferenceException;
