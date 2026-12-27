export interface FileContext {
  parent: FileContext | null;
  fileName: string;
  line: number;
  variableExplicitDefine?: boolean;
  arrayDefaultBase?: '0' | '1';
  stringCompareText?: boolean;
}

let _fileContext: FileContext | null = null;

export function getCurrentFileContext(): FileContext | null {
  return _fileContext;
}

export function setCurrentFileContext(context: FileContext | null): void {
  _fileContext = context;
}
