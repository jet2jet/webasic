import exceptionClass from '../helper/exceptionClass.mts';
import SystemException from './SystemException.mts';

const ArithmeticException = exceptionClass(
  'ArithmeticException',
  SystemException
);
type ArithmeticException = InstanceType<typeof ArithmeticException>;
export default ArithmeticException;
