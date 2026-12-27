import assert from 'node:assert/strict';
import { test } from 'node:test';
import BasicError from './error/BasicError.mts';
import { runBasic, Interpreter } from './execute.mts';

const examples = [
  ['10 if true then 30 else 20\n20 end\n30 print 5', ' 5 '],
  [
    'structure s\ndim data(3) as integer\nend structure\ndim rec as s:rec.data(2)=4:print rec.data(2)',
    ' 4 ',
  ],
  [
    'defbyte a:deflng b:defsng c:defdbl d:defobj e:defvar f:print len(a);len(b);len(c);len(d);e;f',
    ' 1  4  4  8  0  0 ',
  ],
  [
    'select case 8:case is > 5:print "high":case else:print "low":end select',
    'high',
  ],
  ['do:n=n+1:loop while n<3:print n', ' 3 '],
  ['for n=1 to 10:exit for:next:print n', ' 1 '],

  ['print str$(12);str(-5);cstr(2)', ' 12-52'],
  [
    'dim b as byte, i as integer, l as long, d as double:print len(b);len(i);len(l);len(d);len(true);len(42)',
    ' 1  2  4  8  1  4 ',
  ],
  ['dim a(-3 to 4,1 to 5):print lbound(a);ubound(a,2)', '-3  5 '],
  [
    'print culng(3000000000);cint(2.8);ctype(3,system.int32)',
    ' 3000000000  3  3 ',
  ],

  ['print (2+3)*4: print 9 mod 4; "!"', ' 20 \n 1 !'],
  ['dim a(1 to 2, -1 to 1) as integer:a(2,-1)=12:print a(2,-1)', ' 12 '],
  ['option base 1:dim a(3):a(2)=1:redim a(4):print a(2)', ' 0 '],
  ['option explicit:const a=4:dim b as integer:b=a*2:print b', ' 8 '],
  ['defstr a-c:defbool d:defint x:print len(a);d;x', ' 0 False 0 '],
  ['print ctype("42",integer);cbool(1);cstr(2);cdbl("1.5")', ' 42 True2 1.5 '],
  [
    'for i=3 to 1 step -1:for j=1 to 2:print i;:next j:next i',
    ' 3  3  2  2  1  1 ',
  ],
  ['do while n<3:n=n+1:loop:do:n=n-1:loop until n=0:print n', ' 0 '],
  ['do until n=4:n=n+1:if n=3 then exit do\nloop:print n', ' 3 '],
  ['while i<2:i=i+1:wend:while i<5:i=i+1:end while:print i', ' 5 '],
  ['if 1<2 then print "ok" else print "ng"', 'ok'],
  [
    'if false then\nprint "bad"\nelseif true then\nif true then print 42\nelse\nprint 0\nend if',
    ' 42 ',
  ],
  ['option compare text:if "a"="A" then print "yes"', 'yes'],
  [
    'select case 3:case 1,2:print 0:case 3 to 5:print 1:case else:print 2:end select',
    ' 1 ',
  ],
  ['goto main\nsub1: print 2;:return\nmain: gosub sub1:print 3', ' 2  3 '],
  ['10 gosub 30\n20 end\n30 print 1:return', ' 1 '],
  ['print "a";spc(2);"b";tab(7);"c"', 'a  b  c'],
  ['print 9:cls:locate 4,3:print csrlin;pos(0)', ' 4  6 '],
  ['print left$("abc",2);right("xy",1);chr$(65);asc("a")', 'abyA 97 '],
  ['s$="abcd":mid$(s$,2,2)="XYZ":print s$;mid(s$,2,1)', 'aXYdX'],
  [
    'print trim(" x ");ltrim(" y");rtrim("z ");ucase("ab");lcase("X")',
    'xyzABx',
  ],
  ['print strreverse("xyz");space$(2);string$(3,65);len("xyz")', 'zyx  AAA 3 '],
  [
    'print sin(0);cos(0);tan(0);atn(0);abs(-3);sgn(-2);int(-1.2);fix(-1.2);exp(0);log(1)',
    ' 0  1  0  0  3 -1 -2 -1  1  0 ',
  ],
  ['print len(date$);len(time$);timer>=0', ' 10  8 True'],
  ['randomize 15:x=rnd:print x=rnd(0);rnd(-5)=rnd(-5)', 'TrueTrue'],
  ['def fnSq(x)=x*x:print fnsq(4)', ' 16 '],
  ['def fnTwice(x)\nfntwice=x*2\nend def\nprint fntwice(3)', ' 6 '],
  ['sub inc(byref x)\nx=x+1\nend sub\na=2:call inc(a):print a', ' 3 '],
  [
    'function f(byval n)\nif n<=1 then return 1\nreturn n*f(n-1)\nend function\nprint f(5)',
    ' 120 ',
  ],
  [
    'function tick()\nstatic n as integer:n=n+1:tick=n\nend function\nprint tick();tick()',
    ' 1  2 ',
  ],
  [
    'type pair\nx as integer\ny as string\nend type\ndim a as pair:a.x=3:a.y="!" :print a.x;a.y',
    ' 3 !',
  ],
] as const;
for (const [source, expected] of examples) {
  void test(source.split('\n')[0], () =>
    assert.equal(runBasic(source).replace(/\n$/, ''), expected)
  );
}
void test('host events and input', () => {
  let events = 0;
  assert.equal(
    runBasic('input "Name";s$:doevents:print s$;inkey$', {
      input: () => 'abc',
      inputc: () => 'k',
      doevents: () => events++,
    }),
    'abck\n'
  );
  assert.equal(events, 1);
});
for (const [source, code] of [
  ['print 1/0', 11],
  ['dim a:dim a', 10],
  ['print "unterminated', 2],
  ['if 1:endif', 2],
  ['do while:loop', 2],
  ['for i=1 to 2:next j', 1],
  ['while true', 29],
  ['wend', 30],
  ['loop', 32],
  ['do', 31],
  ['type cycle:x as cycle:end type:dim a as cycle', 2],
  ['goto missing', 8],
  ['return', 3],
  ['next', 1],
  ['option explicit:print unknown', 2],
  ['const x=1:x=2', 383],
  ['dim a(1):a(2)=0', 9],
  ['print cint(32768)', 6],
  ['print cbyte(256)', 6],
] as const) {
  void test('error ' + source, () =>
    assert.throws(
      () => runBasic('\n' + source),
      (e) => e instanceof BasicError && e.code === code && e.line === 2
    )
  );
}

void test('suspended input inside a Sub resumes at the same instruction', async () => {
  const vm = new Interpreter({
    input(prompt, done) {
      assert.equal(prompt, 'name');
      queueMicrotask(() => done('Ada'));
    },
  });
  assert.equal(
    await vm.runAsync(
      'sub ask()\ninput "name"; n$:print n$\nend sub\ncall ask()'
    ),
    'Ada\n'
  );
});
void test('stopping an input wait discards its continuation', async () => {
  const vm = new Interpreter({
    input() {
      return undefined;
    },
  });
  const pending = vm.runAsync('input x:print x');
  vm.stop();
  assert.equal(await pending, '');
});

void test('Print sign column does not affect strings or conversions', () => {
  assert.equal(
    runBasic('print 0;1.5;-2;"3";true;str$(4);cstr(5)'),
    ' 0  1.5 -2 3True 45\n'
  );
  assert.equal(runBasic('print 1,2'), ' 1' + ' '.repeat(13) + '2 \n');
});
