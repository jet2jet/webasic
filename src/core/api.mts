import { Interpreter, type Handlers } from './execute.mts';

let current: Interpreter | null = null;
let events = false;
export function IsBasicRunning(): boolean {
  return current != null;
}
export function StopBasic(): void {
  current?.stop();
  current = null;
}
export function NeedsDoEvents(): boolean {
  return events;
}
export function SetNeedDoEvents(value: boolean): void {
  events = value;
}
export function PreProcessBasicInputChar(
  sequence: string
): string | true | null {
  return current?.keys.input(sequence) ?? null;
}
export function BasicInitialize(
  complete?: (version: string, implementationNote: string) => void
): void {
  complete?.(
    '0.100.0',
    '実装済み: ( )付き四則演算、大小等しい比較、Mod、And、Or、Xor、Not、AndAlso、OrElse、: 区切り、オーバーフロー(JavaScript)、webasic.stdlib.jsサポート、Dim 変数宣言(多次元配列サポート)、Static 変数宣言、Const、ReDim、DefBool、DefByte、DefInt、DefLng、DefSng、DefDbl、DefStr、DefObj、DefVar、CType、Cxxx(変換関数)、Do/Loop(While, Until)、For...Next、While...Wend(End While)、複数行If(解析ミスの可能性あり)、1行If、Select Case文、GoTo、GoSub、Return(GoSub/関数終了のいずれも)、Print(Spc・Tabサポート)、Cls、Input(英数字のみ入力可能)、InKey$(特殊文字は上下左右のみ)、Pos、Locate、Csrlin、Str($)、Left($)、Right($)、Chr($)、Asc、Mid($)、Mid($)ステートメント、LTrim($)、RTrim($)、Trim($)、LCase($)、UCase($)、Space($)、String($)関数、StrReverse、Len(文字列、数値、Bool)、Sin、Cos、Tan、Atn、Abs、Sgn、Int、Fix、Exp、Log、Line、Circle、Paint、PSet、PreSet、Timer、Date$(読み取りのみ)、Time$(読み取りのみ)、Randomize、Rnd、DoEvents、Sub、Function、Def Fn(1行・複数行)、Exit <ブロック>、Type(Structure)(データのコピーは未サポート・配列メンバ変数は一部サポート)、Option Base、Option Compare、Option Explicit、Keyステートメント、On Keyステートメント'
  );
}

// Keep the active run separate from any replacement started by an event handler.
export async function RunBasic(
  source: string,
  handlers: Handlers = {}
): Promise<string> {
  StopBasic();
  const instance = new Interpreter({
    ...handlers,
    automaticEvents: () => handlers.automaticEvents?.() ?? NeedsDoEvents(),
  });
  current = instance;
  try {
    handlers.output?.({ op: 3, col: 0, row: 0, text: '' });
    const text = await instance.runAsync(source);
    if (current === instance) {
      handlers.output?.({ op: 3, col: 0, row: 0, text: '--- OK' });
    }
    return text;
  } catch (error) {
    if (handlers.error == null) {
      throw error;
    }
    handlers.error(error);
    return '';
  } finally {
    if (current === instance) {
      current = null;
    }
  }
}
