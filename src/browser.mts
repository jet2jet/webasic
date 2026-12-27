import { ConsoleBuffer } from './consoleBuffer.mts';
import {
  BasicInitialize,
  IsBasicRunning,
  NeedsDoEvents,
  PreProcessBasicInputChar,
  RunBasic,
  SetNeedDoEvents,
  StopBasic,
} from './core/api.mts';
import type { Handlers } from './core/execute.mts';
import { inputEditor } from './inputEditor.mts';
import { keySequence } from './keySequence.mts';

let host: Handlers | undefined;
let detach: (() => void) | undefined;
export function MyBasicInitialize(): void {
  const root = document.getElementById('basic_window');
  if (root == null) {
    throw new Error('Missing basic_window');
  }
  if (detach != null) {
    StopBasic();
    detach();
  }
  const canvas = document.createElement('canvas'),
    screen = document.createElement('pre');
  canvas.className = 'basicWindowCanvas';
  canvas.width = 640;
  canvas.height = 480;
  screen.className = 'basicWindowConsole';
  root.replaceChildren(canvas, screen);
  const ctx = canvas.getContext('2d');
  const buffer = new ConsoleBuffer();
  let editor: HTMLSpanElement | undefined;
  const cancelInput = () => {
    editor = undefined;
    screen.textContent = buffer.text;
  };
  screen.addEventListener('click', () => editor?.focus());
  let input = '';
  const keydown = (e: KeyboardEvent) => {
    if (
      editor != null ||
      !IsBasicRunning() ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    const seq = keySequence(e.key);
    if (seq === '') {
      return;
    }
    e.preventDefault();
    const value = PreProcessBasicInputChar(seq);
    if (value !== true) {
      input = value ?? seq;
    }
  };
  window.addEventListener('keydown', keydown);
  detach = () => window.removeEventListener('keydown', keydown);
  host = {
    output(packet) {
      const pos = buffer.write(packet);
      screen.textContent = buffer.text;
      return pos;
    },
    cancelInput,
    input(message, complete, scope, showMark) {
      input = '';
      const edit = buffer.beginInput(scope, message, showMark, complete);
      const field = document.createElement('span');
      editor = field;
      inputEditor(screen, field, message, edit, () => {
        if (editor !== field) {
          return false;
        }
        editor = undefined;
        return true;
      });
    },
    inputc() {
      const s = input;
      input = '';
      return s;
    },
    createImage: () => new ImageData(canvas.width, canvas.height),
    putImage(image, rect) {
      if (image instanceof ImageData) {
        ctx?.putImageData(image, 0, 0, ...rect);
      }
    },
    error(error) {
      buffer.write({ op: 3, row: 0, col: 0, text: String(error) });
      cancelInput();
    },
  };
  const checkbox = document.getElementById('need_do_events');
  if (checkbox instanceof HTMLInputElement) {
    checkbox.checked = NeedsDoEvents();
  }
  BasicInitialize((version, implementationNote) => {
    const versionElement = document.getElementById('PrintVer');
    if (versionElement != null) {
      if (version.split('.')[0] === '0') {
        version += ' (Beta)';
      }
      versionElement.textContent = version;
    }
    const info = document.getElementById('ImplementationNote');
    if (info != null) {
      info.textContent = implementationNote;
    }
  });
}
export async function MyRunBasic(): Promise<void> {
  if (host == null) {
    MyBasicInitialize();
  }
  const source = document.getElementById('main_code') as
    (HTMLTextAreaElement & { editor?: { getValue(): string } }) | null;
  if (source != null) {
    await RunBasic(source.editor?.getValue() ?? source.value, host);
  }
}
export function MyStopBasic(): void {
  StopBasic();
}
export function MyToggleNeedDoEvents(): void {
  const checkbox = document.getElementById('need_do_events');
  if (checkbox instanceof HTMLInputElement) {
    SetNeedDoEvents(checkbox.checked);
  }
}
