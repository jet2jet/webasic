import {
  getCurrentFileContext,
  setCurrentFileContext,
  type FileContext,
} from './context/fileContext.mts';
import { execute } from './controlFlow.mts';
import { type Scalar } from './formulas/expression.mts';
import { type GraphicsHost } from './graphics.mts';
import { Keys } from './keys.mts';
import { compile, type Program } from './program.mts';
import { systemClasses, type RuntimeClasses } from './runtime.mts';
import { Scope as BasicScope } from './Scope.mts';
import { Variables } from './variables.mts';

export type Execution = Generator<void | Promise<void>, Scalar>;
export interface PrintBuffer {
  op: 1 | 2 | 3;
  col: number;
  row: number;
  text: string;
}
export interface Handlers extends GraphicsHost {
  output?(buffer: PrintBuffer): void | { col: number; row: number };
  input?(
    prompt: string,
    complete: (line: string) => void,
    scope: BasicScope,
    showMark: boolean
  ): string | void;
  cancelInput?(): void;
  automaticEvents?(): boolean;
  inputc?(): string;
  error?(error: unknown): void;
  doevents?(): void;
  classes?: RuntimeClasses;
  functions?: ReadonlyMap<string, (...args: Scalar[]) => Scalar>;
}
export interface Session {
  program: Program;
  vars: Variables;
  io: BasicScope;
  handlers: Handlers;
  keys: Keys;
  context: FileContext;
  classes: RuntimeClasses;
  control: { stopped: boolean; cancelInput?(): void };
  stop(): void;
  finish(program: Execution): Scalar;
}
export class Interpreter {
  keys = new Keys();
  private context: FileContext = {
    parent: null,
    fileName: '',
    line: 0,
  };
  private readonly classes = new Map(systemClasses);
  private program!: Program;
  private vars!: Variables;
  private io!: BasicScope;
  private control: Session['control'] = { stopped: false };
  private readonly handlers: Handlers;
  constructor(handlers: Handlers = {}) {
    this.handlers = handlers;

    handlers.classes?.forEach((ctor, name) =>
      this.classes.set(name.toLowerCase(), ctor)
    );
  }
  stop(): void {
    this.control.stopped = true;
    this.control.cancelInput?.();
  }
  // A suspended browser program must not leak its file context to another run.
  private withContext<T>(fn: () => T): T {
    const previous = getCurrentFileContext();
    setCurrentFileContext(this.context);
    try {
      return fn();
    } finally {
      setCurrentFileContext(previous);
    }
  }
  private start(source: string): Execution {
    this.control = { stopped: false };
    this.io = new BasicScope(this.handlers);
    this.context = { parent: null, fileName: '', line: 0 };

    this.keys = new Keys();

    this.program = this.withContext(() => compile(source, this.context));
    this.vars = new Variables(this.context, this.program);
    const { program, vars, io, handlers, keys, context, classes, control } =
      this;
    return execute(
      {
        program,
        vars,
        io,
        handlers,
        keys,
        context,
        classes,
        control,
        stop: () => this.stop(),
        finish: (p) => this.finish(p),
      },
      this.vars.globals,
      0,
      this.program.lines.length,
      ''
    );
  }
  private finish(program: Execution): Scalar {
    for (;;) {
      const step = program.next();
      if (step.done) {
        return step.value;
      }
      if (step.value != null) {
        this.stop();
        throw new TypeError('Asynchronous input requires runAsync');
      }
    }
  }
  run(source: string): string {
    const program = this.start(source);
    this.withContext(() => this.finish(program));
    return this.io.transcript;
  }
  async runAsync(source: string): Promise<string> {
    const program = this.start(source);
    for (;;) {
      const step = this.withContext(() => program.next());
      if (step.done) {
        return this.io.transcript;
      }
      await (step.value ??
        new Promise<void>((resolve) => setTimeout(resolve, 0)));
    }
  }
}
export function runBasic(source: string, handlers: Handlers = {}): string {
  return new Interpreter(handlers).run(source);
}
