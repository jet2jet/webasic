import Exception from '../exceptions/Exception.mts';
import { Public } from '../types/accessors.mts';
import SystemString from '../types/String.mts';
import Class, { ParentCtorArgs, ConstructorArg } from './Class.mts';

// All derived exceptions forward the same overloads without changing the error stack.
export default function exceptionClass(
  name: string,
  base: new () => Exception
): typeof Exception {
  const message = ConstructorArg('message');
  const one = ParentCtorArgs(base, [message]);
  const both = ParentCtorArgs(base, [
    message,
    ConstructorArg('innerException'),
  ]);
  const inherit = () => undefined;
  return Class(name)
    .Inherits(base)
    .Constructor(Public, inherit)
    .Constructor(Public, [[String, 'message']], inherit, one)
    .Constructor(Public, [[SystemString, 'message']], inherit, one)
    .Constructor(
      Public,
      [
        [String, 'message'],
        [Exception, 'innerException'],
      ],
      inherit,
      both
    )
    .Constructor(
      Public,
      [
        [SystemString, 'message'],
        [Exception, 'innerException'],
      ],
      inherit,
      both
    )
    .EndClass();
}
