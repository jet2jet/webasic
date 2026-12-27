import exceptionClass from '../helper/exceptionClass.mts';
import ArithmeticException from './ArithmeticException.mts';

const DivideByZeroException = exceptionClass(
  'DivideByZeroException',
  ArithmeticException
);
type DivideByZeroException = InstanceType<typeof DivideByZeroException>;
export default DivideByZeroException;
