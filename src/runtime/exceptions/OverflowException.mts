import exceptionClass from '../helper/exceptionClass.mts';
import ArithmeticException from './ArithmeticException.mts';

const OverflowException = exceptionClass(
  'OverflowException',
  ArithmeticException
);
type OverflowException = InstanceType<typeof OverflowException>;
export default OverflowException;
