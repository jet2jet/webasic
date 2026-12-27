import exceptionClass from '../helper/exceptionClass.mts';
import Exception from './Exception.mts';

const ApplicationException = exceptionClass('ApplicationException', Exception);
type ApplicationException = InstanceType<typeof ApplicationException>;
export default ApplicationException;
