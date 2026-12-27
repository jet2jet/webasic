import type { FileContext } from './context/fileContext.mts';
import { lex, syntax, split, type Tokens } from './formulas/expression.mts';

export function sourceLines(
  source: string,
  context: FileContext,
  label: (key: string) => void,
  emit: (words: Tokens) => void
): void {
  source.split(/\r\n?|\n/).forEach((line, i) => {
    context.line = i + 1;
    const words = lex(line);
    if (/^\d+$/.test(words[0] ?? '')) {
      label(words.shift()!);
    }
    if (
      words[1] === ':' &&
      !/^(do|loop|while|for|if|select|case|else|return|cls|wend|next|end|print|doevents|stop|endif|endwhile|endsub|enddef|endfunction|endselect|randomize)$/i.test(
        words[0]!
      )
    ) {
      label(words[0]!);
      words.splice(0, 2);
    }

    // Each Else binds to the nearest inline If without an alternative.
    const branches: boolean[] = [];
    for (const part of split(words, ':')) {
      while (part.length) {
        if (part[0] === 'if') {
          const then = part.indexOf('then');
          if (then < 2) {
            syntax('Then');
          }
          if (then === part.length - 1) {
            if (branches.length) {
              syntax();
            }
            emit(part);
            break;
          }
          if (part[then + 1] === 'else') {
            syntax();
          }
          emit(part.splice(0, then + 1));
          branches.push(false);
          continue;
        }
        if (!branches.length) {
          emit(part);
          break;
        }
        if (part[0] === 'else') {
          while (branches[branches.length - 1] === true) {
            branches.pop();
            emit(['endif']);
          }
          if (!branches.length || part.length === 1) {
            syntax('Else');
          }
          branches[branches.length - 1] = true;
          emit(part.splice(0, 1));
          continue;
        }
        const alt = part.indexOf('else');
        const statement = part.splice(0, alt < 0 ? part.length : alt);
        if (statement.length === 1 && /^\d+$/.test(statement[0]!)) {
          statement.unshift('goto');
        }
        emit(statement);
      }
    }
    branches.forEach(() => emit(['endif']));
  });
}
