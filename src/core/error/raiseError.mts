import { getCurrentFileContext } from '../context/fileContext.mts';
import BasicError from './BasicError.mts';

export default function raiseError(num: number, msg?: string): never {
  const context = getCurrentFileContext();
  throw new BasicError(num, context != null ? context.line : null, msg);
}
