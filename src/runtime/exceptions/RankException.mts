import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const RankException = exceptionClass('RankException', SystemException);
type RankException = InstanceType<typeof RankException>;
export default RankException;
