import { getCurrentFileContext } from '../context/fileContext.mts';
import { ERROR_SYNTAX_ERROR } from '../error/constants.mts';
import raiseError from '../error/raiseError.mts';
import compareOperatorKeyword from '../utils/compareOperatorKeyword.mts';

export function ParseOptionStatement(
  expression: string,
  _lineData: unknown,
  _realTextPos: unknown
): null {
  const context = getCurrentFileContext();
  const tokens = expression.trim().split(/ +/);
  if (tokens[0] == null) {
    raiseError(ERROR_SYNTAX_ERROR, 'Base, Compare または Explicit');
  }
  const ft = tokens[0];
  if (compareOperatorKeyword(ft, 'Explicit')) {
    let onOff;
    if (tokens.length > 2) {
      raiseError(ERROR_SYNTAX_ERROR, 'ステートメントの最後');
    }
    if (tokens[1] == null) {
      onOff = 'on';
    } else {
      onOff = tokens[1].toLowerCase();
      if (onOff !== 'on' && onOff !== 'off') {
        raiseError(ERROR_SYNTAX_ERROR, 'On または Off');
      }
    }
    if (context != null) {
      context.variableExplicitDefine = onOff === 'on';
    }
  } else if (compareOperatorKeyword(ft, 'Base')) {
    if (tokens[1] == null || (tokens[1] !== '0' && tokens[1] !== '1')) {
      raiseError(ERROR_SYNTAX_ERROR, '0 または 1');
    } else if (tokens.length > 2) {
      raiseError(ERROR_SYNTAX_ERROR, 'ステートメントの最後');
    }
    if (context != null) {
      context.arrayDefaultBase = tokens[1];
    }
  } else if (compareOperatorKeyword(ft, 'Compare')) {
    if (tokens[1] == null) {
      raiseError(ERROR_SYNTAX_ERROR, 'Binary または Text');
    } else if (tokens.length > 2) {
      raiseError(ERROR_SYNTAX_ERROR, 'ステートメントの最後');
    }
    const cmode = tokens[1].toLowerCase();
    if (cmode !== 'binary' && cmode !== 'text') {
      raiseError(ERROR_SYNTAX_ERROR, 'Binary または Text');
    }
    if (context != null) {
      context.stringCompareText = cmode === 'text';
    }
  } else {
    raiseError(ERROR_SYNTAX_ERROR, 'Base, Compare または Explicit');
  }

  return null;
}
