import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runBasic, Interpreter } from './execute.mts';
void test('structure constructor runs after fields, and a method mutates the receiver', () => {
  const source = `Option Base 0
Cls
Type TestType
    a As Integer = 2
    b As String * 4
    c(1 To 2, 1) As Integer

    Public Function Test() As Integer
        Print "Test called."; a
        a = a + 2
        c(2, 1) = 3
        Return 8 + a
    End Function

    Public Sub New()
        Print "In New():"; a
    End Sub
End Type

Dim t As TestType
t.b = "Hello"
t.c(1, 1) = 9

Print t.a, """"; t.b; """"
t.a = t.a + 3
Print t.Test()
Print t.a, t.c.Length`;
  assert.equal(
    runBasic(source),
    'In New(): 2 \n 2            "Hell"\nTest called. 5 \n 15 \n 7             4 \n'
  );
});

void test('Structure supports independent instances, parameters and unqualified calls', () => {
  const code = `Option Explicit
Structure Counter
 value As Integer
 Public Sub New(n As Integer)
   value=n
 End Sub
 Public Sub Add(n As Integer)
   Me.value=value+n
 End Sub
 Public Function Read() As Integer
   Read=value
 End Function
 Public Function Twice() As Integer
   Return Read()*2
 End Function
End Structure
Type Other
 Public Function Read() As Integer
   Return 42
 End Function
End Type
Dim x As New Counter(3),y As New Counter(10),z As Other
Call x.Add(4)
y.Add 1
Print x.Twice();y.Read();z.Read()`;
  assert.equal(runBasic(code), ' 14  11  42 \n');
});
void test('fixed strings pad and truncate through copies', () => {
  assert.equal(
    runBasic(
      'type t:s as string * 4:end type:dim a as t,b as t:a.s="z":b=a:a.s="abcde":print "[";b.s;"]";a.s;len(b.s)'
    ),
    '[z   ]abcd 4 \n'
  );
});
void test('ReDim Preserve initializes only new elements', () => {
  assert.equal(
    runBasic(
      'type x:n as integer:public sub new():print "!";:n=1:end sub:end type:dim a(1) as x:a(0).n=4:redim preserve a(2):print a(0).n;a(2).n'
    ),
    '!!! 4  1 \n'
  );
});
void test('duplicate member names are rejected', () =>
  assert.throws(
    () => runBasic('type x:n as long:public sub n():end sub:end type'),
    { code: 10 }
  ));

void test('method results can be passed to procedures without assigning to the method', () => {
  assert.equal(
    runBasic(
      'type x:public function f() as integer:return 8:end function:end type:sub show(n):print n:end sub:dim t as x:call show(t.f())'
    ),
    ' 8 \n'
  );
});
void test('constructor and method resume after input in the same instance', async () => {
  const answers = ['hello', 'world'];
  const vm = new Interpreter({
    input(_prompt, done) {
      queueMicrotask(() => done(answers.shift()!));
    },
  });
  const source =
    'structure box:s as string * 4:public sub new():input s:end sub:public sub change():input s:end sub:end structure:dim b as box:print b.s:call b.change():print b.s';
  assert.equal(await vm.runAsync(source), 'hell\nworl\n');
});
