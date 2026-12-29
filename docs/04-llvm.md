# LLVM IR 入门，为什么 4 减 9 会得到 251

用 JavaScript 算 `4 - 9`，结果是 `-5`。同样的数字交给下面的 C 函数，得到的却是 `251`。读懂这个差异，只要认识 LLVM IR 中的一个类型和一条指令。

## 先编译，再看中间结果

把下面的代码保存成 `card.c`。这里故意选用无符号的 `unsigned char`，在本例的 8 位字节环境里，它只能表示 0 到 255。

```c
#include <stdio.h>

unsigned char left(unsigned char total, unsigned char used) {
  return total - used;
}

int main(void) {
  printf("%d %d\n", left(9, 4), left(4, 9));
}
```

装好 [Clang](https://clang.llvm.org/docs/CommandGuide/clang.html)，在文件所在目录执行下面三行。

```sh
clang -std=c11 -Wall -Wextra card.c -o card
./card
clang -S -emit-llvm -O1 card.c -o card.ll
```

程序打印 `5 251`。最后一条命令用 `-O1` 开启优化，用 `-S -emit-llvm` 导出文本形式的中间表示。LLVM 是一套编译工具和库，IR 是编译过程里用来描述程序的中间语言。Clang 在这里负责理解 C 代码并产生 IR。

## 在 card.ll 里找 @left

用 Apple Clang 21 实测，函数体的关键两行如下。不同版本产生的编号和指令组合可能有差别。

```llvm
%3 = sub i8 %0, %1
ret i8 %3
```

`%0` 和 `%1` 是两个输入，`sub` 做减法，`%3` 保存结果，`ret` 把它返回。`i8` 表示 8 位整数，类型本身没有区分有符号和无符号。这里的 [sub 指令](https://llvm.org/docs/LangRef.html#sub-instruction) 没有额外溢出标记，结果保留低 8 位。

按 [C11 草案第 6.3.1 节](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf) 的整数转换规则，两个操作数先提升成 `int`，相减得到 `-5`。返回时转为 8 位无符号数，`-5 + 256 = 251`。编译器可以把这两步简化成上面的 8 位减法。若看到先扩展再截断的写法，也可能得到完全相同的结果。

## 打开浏览器控制台，用三行 JavaScript 对照

```js
const delta = 4 - 9
console.log(delta)
console.log(Uint8Array.of(delta)[0])
```

输出是 `-5` 和 `251`。试着只把 C 函数的返回类型改为 `int` 再编译，输出就会变成 `5 -5`。做跨语言对照，记得同时测正数、零和负数。

## Wasm、LLVM 和 OLLVM 分别在哪一层

```text
C 源码 → Clang → LLVM IR → 目标后端 → 目标文件
WAT 文本 → wat2wasm → Wasm 模块
```

第一条路线可以选择 WebAssembly 目标。第二条路线可以用 [WABT](https://github.com/WebAssembly/wabt) 直接把 [WAT 文本](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Understanding_the_text_format) 转为二进制。只看到 `.wasm` 文件，无法确定上游用了哪条路线。

[Obfuscator-LLVM](https://github.com/obfuscator-llvm/obfuscator) 是在 LLVM 基础上加入混淆变换的项目，常缩写为 OLLVM。普通的 `-O1` 是编译优化选项。确认项目用了哪种处理，最可靠的依据是构建命令、依赖和实际产物。
