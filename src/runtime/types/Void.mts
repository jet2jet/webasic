import defineClassAttrs from '../helper/defineClassAttrs.mts';
import BaseType from './BaseType.mts';

export default class Void extends BaseType<void> {}
defineClassAttrs(Void, 'Void', BaseType);
