import exceptionClass from '../helper/exceptionClass.mts';
import ArgumentException from './ArgumentException.mts';

const ArgumentOutOfRangeException = exceptionClass(
  'ArgumentOutOfRangeException',
  ArgumentException
);
type ArgumentOutOfRangeException = InstanceType<
  typeof ArgumentOutOfRangeException
>;
export default ArgumentOutOfRangeException;
