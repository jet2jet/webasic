import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const ArgumentException = exceptionClass('ArgumentException', SystemException);
type ArgumentException = InstanceType<typeof ArgumentException>;
export default ArgumentException;
