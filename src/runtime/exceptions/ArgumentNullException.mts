import exceptionClass from '../helper/exceptionClass.mts';
import ArgumentException from './ArgumentException.mts';

const ArgumentNullException = exceptionClass(
  'ArgumentNullException',
  ArgumentException
);
type ArgumentNullException = InstanceType<typeof ArgumentNullException>;
export default ArgumentNullException;
