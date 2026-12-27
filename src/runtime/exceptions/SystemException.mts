import exceptionClass from '../helper/exceptionClass.mts';
import Exception from './Exception.mts';

const SystemException = exceptionClass('SystemException', Exception);
type SystemException = InstanceType<typeof SystemException>;
export default SystemException;
