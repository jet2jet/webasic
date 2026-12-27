import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const MemberAccessException = exceptionClass(
  'MemberAccessException',
  SystemException
);
type MemberAccessException = InstanceType<typeof MemberAccessException>;
export default MemberAccessException;
