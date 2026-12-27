import exceptionClass from '../helper/exceptionClass.mts';
import ArithmeticException from './ArithmeticException.mts';

const NotFiniteNumberException = exceptionClass(
  'NotFiniteNumberException',
  ArithmeticException
);
type NotFiniteNumberException = InstanceType<typeof NotFiniteNumberException>;
export default NotFiniteNumberException;
