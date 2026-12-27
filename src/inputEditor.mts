import { columns, type ConsoleBuffer } from './consoleBuffer.mts';
export function inputEditor(
  screen: HTMLElement,
  field: HTMLSpanElement,
  message: string,
  edit: ReturnType<ConsoleBuffer['beginInput']>,
  finish: () => boolean
): void {
  const frame = document.createElement('span');
  frame.style.cssText =
    'display:block;white-space:break-spaces;word-break:break-all;width:' +
    columns +
    'ch';
  const before = document.createTextNode(''),
    after = document.createTextNode('');

  field.contentEditable = 'plaintext-only';
  field.spellcheck = false;
  field.setAttribute('role', 'textbox');
  field.setAttribute('aria-label', message || 'Input');
  field.style.outline = 'none';
  frame.append(before, field, after);
  screen.replaceChildren(frame);
  const line = () =>
    field.textContent.replace(/\r\n?|\n/g, ' ').replace(/\u00a0/g, ' ');
  const update = () => {
    const length = Array.from(line()).length;
    [before.data, after.data] = edit.preview(length);
    // Give the browser a caret box even on a completely blank line.
    field.style.display = length === 0 ? 'inline-block' : 'inline';
    field.style.minWidth = length === 0 ? '1px' : '';
    field.style.marginRight = length === 0 ? '-1px' : '';
  };
  const submit = () => {
    if (!finish()) {
      return;
    }
    const value = line();

    edit.submit(value);
  };
  field.addEventListener('input', update);
  field.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain');
    if (text == null || !/[\r\n]/.test(text)) {
      return;
    }
    // Keep a multi-line paste inside the active INPUT, never submit subsequent lines.
    event.preventDefault();
    const selection = window.getSelection();
    if (selection == null || selection.rangeCount === 0) {
      return;
    }
    const range = selection.getRangeAt(0);
    if (!field.contains(range.commonAncestorContainer)) {
      return;
    }
    const node = document.createTextNode(text.replace(/\r\n?|\n/g, ' '));
    range.deleteContents();
    range.insertNode(node);
    selection.collapse(node, node.length);
    update();
  });
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      submit();
    }
  });
  field.addEventListener('beforeinput', (event) => {
    if (
      event.inputType === 'insertParagraph' ||
      event.inputType === 'insertLineBreak'
    ) {
      event.preventDefault();
      if (!event.isComposing) {
        submit();
      }
    }
  });
  update();
  field.focus();
}
