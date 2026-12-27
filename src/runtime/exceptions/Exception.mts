import Class, { ConstructorArg, ParentCtorArgs } from '../helper/Class.mts';
import { Public } from '../types/accessors.mts';
import SystemString from '../types/String.mts';

// Split the declaration so the recursive parameter has an initialized type token.
interface Fields extends Error {
  readonly Name: string;
  Message: string;
  readonly InnerException: Fields | null;
  _innerException?: InstanceType<typeof root>;
}
const message = ParentCtorArgs(Error, [ConstructorArg('message')]);
const root = Class<Fields>('Exception')
  .Inherits(Error)
  .Constructor(Public, function () {
    this.name = this.GetType().get_Name();
  })
  .Constructor(
    Public,
    [[String, 'message']],
    function () {
      this.name = this.GetType().get_Name();
    },
    message
  );
const Exception = root
  .Constructor(
    Public,
    [[SystemString, 'message']],
    function () {
      this.name = this.GetType().get_Name();
    },
    message
  )
  .Constructor(
    Public,
    [
      [SystemString, 'message'],
      [root, 'innerException'],
    ],
    function (_, inner) {
      this.name = this.GetType().get_Name();
      this._innerException = inner;
    },
    message
  )
  .Constructor(
    Public,
    [
      [String, 'message'],
      [root, 'innerException'],
    ],
    function (_, inner) {
      this.name = this.GetType().get_Name();
      this._innerException = inner;
    },
    message
  )
  .Property(Public, String, 'Name', function () {
    return this.name;
  })
  .Property(
    Public,
    String,
    'Message',
    function () {
      return this.message;
    },
    function (value) {
      this.message = value;
    }
  )
  .Property(
    Public,
    root,
    'InnerException',
    function () {
      return this._innerException ?? null;
    },
    null,
    true
  )
  .EndClass();
type Exception = InstanceType<typeof Exception>;
export default Exception;
