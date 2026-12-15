#!/usr/bin/env python3
"""
py2js — fast first-pass Python -> JavaScript porter (for MIT-licensed Ballistica gameplay code).

    python3 -I tools/port/py2js.py <file.py> [--map tools/port/ballistica_map.json] [--only Class.method,func] [-o out.js]

It never executes the input: the file is only parsed with Python's `ast` module.
What it does:
  * translates syntax: classes, methods, functions, if/elif/else, for/while, try, lambdas, comprehensions,
    f-strings, slicing, `and/or/not`, `is None`, `in`, chained comparisons, tuple unpacking, ternaries;
  * rewrites engine/library calls through a mapping table (regex on the generated JS), e.g.
    `bs.time()` -> `g.time`, `random.random()` -> `rng.next()`;
  * marks every remaining engine call it has no mapping for with /* TODO-PORT */ and prints a report,
    so a human (or Claude) reviews exactly the lines that touch a different engine.
What it does NOT do: make engine semantics match. The output is a draft to review, not drop-in code.
"""
import ast, json, re, sys, os

INDENT = "  "
BINOP = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/", ast.Mod: "%", ast.Pow: "**",
         ast.LShift: "<<", ast.RShift: ">>", ast.BitOr: "|", ast.BitAnd: "&", ast.BitXor: "^"}
CMP = {ast.Eq: "===", ast.NotEq: "!==", ast.Lt: "<", ast.LtE: "<=", ast.Gt: ">", ast.GtE: ">=",
       ast.Is: "===", ast.IsNot: "!=="}
BUILTIN = {
    "len": lambda a: f"{a[0]}.length",
    "abs": lambda a: f"Math.abs({a[0]})",
    "min": lambda a: f"Math.min({', '.join(a)})" if len(a) > 1 else f"Math.min(...{a[0]})",
    "max": lambda a: f"Math.max({', '.join(a)})" if len(a) > 1 else f"Math.max(...{a[0]})",
    "int": lambda a: f"Math.trunc({a[0]})",
    "float": lambda a: f"Number({a[0]})",
    "str": lambda a: f"String({a[0]})",
    "bool": lambda a: f"Boolean({a[0]})",
    "round": lambda a: f"Math.round({a[0]})" if len(a) == 1 else f"(+({a[0]}).toFixed({a[1]}))",
    "print": lambda a: f"console.log({', '.join(a)})",
    "isinstance": lambda a: f"/* TODO-PORT isinstance */ ({a[0]} instanceof {a[1]})",
    "list": lambda a: f"[...{a[0]}]" if a else "[]",
    "range": lambda a: f"__range({', '.join(a)})",
    "enumerate": lambda a: f"{a[0]}.entries()",
    "sum": lambda a: f"{a[0]}.reduce((s, v) => s + v, 0)",
    "sorted": lambda a: f"[...{a[0]}].sort()",
    "super": lambda a: "super",
}


class Porter(ast.NodeVisitor):
    def __init__(self, only=None):
        self.out, self.depth, self.only, self.cls = [], 0, only, None

    def line(self, s=""):
        self.out.append(INDENT * self.depth + s if s else "")

    # ---------------------------------------------------------------- statements
    def body(self, stmts):
        self.depth += 1
        stmts = [s for s in stmts if not self._docstring(s)]
        if not stmts:
            self.line("/* pass */")
        for s in stmts:
            self.stmt(s)
        self.depth -= 1

    @staticmethod
    def _docstring(s):
        return isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant) and isinstance(s.value.value, str)

    def stmt(self, s):
        m = getattr(self, "s_" + type(s).__name__, None)
        if m:
            m(s)
        else:
            self.line(f"/* TODO-PORT unsupported statement: {type(s).__name__} */")

    def s_Module(self, s):
        for x in s.body:
            if isinstance(x, (ast.Import, ast.ImportFrom)):
                continue
            if self._docstring(x):
                continue
            self.stmt(x)

    def wanted(self, name):
        return not self.only or name in self.only or (self.cls and f"{self.cls}.{name}" in self.only) or \
            (self.cls is None and any(o.startswith(name + ".") for o in self.only))

    def s_ClassDef(self, s):
        if self.only and not any(o == s.name or o.startswith(s.name + ".") for o in self.only):
            return
        base = self.e(s.bases[0]) if s.bases else None
        self.line(f"export class {s.name}" + (f" extends {base}" if base else "") + " {")
        prev, self.cls = self.cls, s.name
        self.depth += 1
        statics = [x for x in s.body if isinstance(x, (ast.Assign, ast.AnnAssign))]
        for x in statics:          # class attributes -> class fields
            tgt = x.targets[0] if isinstance(x, ast.Assign) else x.target
            if x.value is not None:
                self.line(f"{self.e(tgt)} = {self.e(x.value)};")           # Python class attrs act as per-instance defaults
        for x in s.body:
            if isinstance(x, (ast.FunctionDef, ast.AsyncFunctionDef)) and self.wanted(x.name):
                self.method(x)
        self.depth -= 1
        self.cls = prev
        self.line("}")
        self.line()

    def args(self, a):
        names = [x.arg for x in a.args]
        if names and names[0] in ("self", "cls"):
            names = names[1:]
        defs = [None] * (len(names) - len(a.defaults)) + [self.e(d) for d in a.defaults]
        defs = defs[-len(names):] if names else []
        ps = [n + (f" = {d}" if d is not None else "") for n, d in zip(names, defs)]
        if a.vararg:
            ps.append("..." + a.vararg.arg)
        for k, d in zip(a.kwonlyargs, a.kw_defaults):
            ps.append(k.arg + (f" = {self.e(d)}" if d is not None else ""))
        return ", ".join(ps)

    def hoist(self, f):
        """Python locals are function-scoped; declare them once at the top so nested blocks share them."""
        params = {a.arg for a in f.args.args + f.args.kwonlyargs} | ({f.args.vararg.arg} if f.args.vararg else set())
        names = []
        def walk(n):
            for c in ast.iter_child_nodes(n):
                if isinstance(c, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda, ast.ClassDef,
                                  ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
                    continue
                if isinstance(c, ast.Name) and isinstance(c.ctx, ast.Store) and c.id not in params and c.id not in names:
                    names.append(c.id)
                walk(c)
        walk(f)
        if names:
            self.depth += 1
            self.line("let " + ", ".join(names) + ";")
            self.depth -= 1

    def method(self, f):
        deco = [self.e(d) for d in f.decorator_list]
        if "property" in deco:
            self.line(f"get {f.name}() {{")
            self.hoist(f)
        else:
            name = "constructor" if f.name == "__init__" else f.name
            static = "static " if "staticmethod" in deco or "classmethod" in deco else ""
            self.line(f"{static}{name}({self.args(f.args)}) {{")
        self.hoist(f)
        self.body(f.body)
        self.line("}")
        self.line()

    def s_FunctionDef(self, f):
        if self.cls is None and self.only and not self.wanted(f.name):
            return
        self.line(f"function {f.name}({self.args(f.args)}) {{")
        self.hoist(f)
        self.body(f.body)
        self.line("}")
    s_AsyncFunctionDef = s_FunctionDef

    def s_Return(self, s):
        self.line("return" + (f" {self.e(s.value)};" if s.value is not None else ";"))

    def _assign_target(self, t, v):
        if isinstance(t, (ast.Tuple, ast.List)):
            return f"[{', '.join(self.e(x) for x in t.elts)}] = {v}"
        return f"{self.e(t)} = {v}"

    def s_Assign(self, s):
        v = self.e(s.value)
        for t in s.targets:
            self.line(f"{self._assign_target(t, v)};")

    def s_AnnAssign(self, s):
        if s.value is None:
            return
        self.line(f"{self.e(s.target)} = {self.e(s.value)};")

    def s_AugAssign(self, s):
        op = BINOP.get(type(s.op), "?")
        self.line(f"{self.e(s.target)} {op}= {self.e(s.value)};")

    def s_Expr(self, s):
        self.line(self.e(s.value) + ";")

    def s_If(self, s, chain=False):
        self.line(("} else if (" if chain else "if (") + self.e(s.test) + ") {")
        self.body(s.body)
        if len(s.orelse) == 1 and isinstance(s.orelse[0], ast.If):
            self.s_If(s.orelse[0], chain=True)
            return
        if s.orelse:
            self.line("} else {")
            self.body(s.orelse)
        self.line("}")

    def s_For(self, s):
        tgt = s.target
        t = f"[{', '.join(self.e(x) for x in tgt.elts)}]" if isinstance(tgt, ast.Tuple) else self.e(tgt)
        it = s.iter
        if isinstance(it, ast.Call) and isinstance(it.func, ast.Name) and it.func.id == "range" and isinstance(tgt, ast.Name):
            a = [self.e(x) for x in it.args]
            lo, hi, st = (("0", a[0], "1") if len(a) == 1 else (a[0], a[1], a[2] if len(a) > 2 else "1"))
            self.line(f"for ({t} = {lo}; {t} < {hi}; {t} += {st}) {{")
        else:
            self.line(f"for ({t} of {self.e(it)}) {{")
        self.body(s.body)
        self.line("}")

    def s_While(self, s):
        self.line(f"while ({self.e(s.test)}) {{")
        self.body(s.body)
        self.line("}")

    def s_Break(self, s): self.line("break;")
    def s_Continue(self, s): self.line("continue;")
    def s_Pass(self, s): self.line("/* pass */")
    def s_Assert(self, s): self.line(f"console.assert({self.e(s.test)});")
    def s_Delete(self, s): self.line(" ".join(f"delete {self.e(t)};" for t in s.targets))
    def s_Global(self, s): self.line(f"/* global {', '.join(s.names)} */")
    def s_Nonlocal(self, s): self.line(f"/* nonlocal {', '.join(s.names)} */")
    def s_Import(self, s): pass
    def s_ImportFrom(self, s): pass

    def s_Raise(self, s):
        self.line(f"throw {self.e(s.exc) if s.exc else 'new Error()'};")

    def s_Try(self, s):
        self.line("try {")
        self.body(s.body)
        for h in s.handlers:
            self.line(f"}} catch ({h.name or '_e'}) {{" + (f"  // {self.e(h.type)}" if h.type is not None else ""))
            self.body(h.body)
        if s.finalbody:
            self.line("} finally {")
            self.body(s.finalbody)
        self.line("}")
    s_TryStar = s_Try

    def s_With(self, s):
        self.line(f"/* TODO-PORT with {', '.join(self.e(i.context_expr) for i in s.items)} */ {{")
        self.body(s.body)
        self.line("}")

    # ---------------------------------------------------------------- expressions
    def e(self, n):
        m = getattr(self, "e_" + type(n).__name__, None)
        return m(n) if m else f"/* TODO-PORT expr {type(n).__name__} */"

    def e_Constant(self, n):
        v = n.value
        if v is None: return "null"
        if v is True: return "true"
        if v is False: return "false"
        if isinstance(v, str): return json.dumps(v, ensure_ascii=False)
        return repr(v)

    def e_Name(self, n):
        return {"self": "this", "cls": "this", "None": "null", "True": "true", "False": "false"}.get(n.id, n.id)

    def e_Attribute(self, n): return f"{self.e(n.value)}.{n.attr}"

    def e_Subscript(self, n):
        sl = n.slice
        if isinstance(sl, ast.Slice):
            lo = self.e(sl.lower) if sl.lower else "0"
            return f"{self.e(n.value)}.slice({lo}" + (f", {self.e(sl.upper)})" if sl.upper else ")")
        if isinstance(sl, ast.UnaryOp) and isinstance(sl.op, ast.USub):
            return f"{self.e(n.value)}.at({self.e(sl)})"
        if isinstance(n.value, ast.Name) and n.value.id[:1].isupper() or (isinstance(n.value, ast.Attribute) and n.value.attr[:1].isupper()):
            return self.e(n.value)        # type hint like list[int] / bs.Vec3[...] in expressions
        return f"{self.e(n.value)}[{self.e(sl)}]"

    def e_Call(self, n):
        a = [self.e(x) for x in n.args] + [f"/* {k.arg}= */ {self.e(k.value)}" if k.arg else f"...{self.e(k.value)}" for k in n.keywords]
        if isinstance(n.func, ast.Name) and n.func.id in BUILTIN:
            return BUILTIN[n.func.id](a)
        f = self.e(n.func)
        if f.endswith(".append"): return f"{f[:-7]}.push({', '.join(a)})"
        if f.endswith(".extend"): return f"{f[:-7]}.push(...{a[0]})"
        if f.endswith(".items") and not a: return f"Object.entries({f[:-6]})"
        if f.endswith(".keys") and not a: return f"Object.keys({f[:-5]})"
        if f.endswith(".values") and not a: return f"Object.values({f[:-7]})"
        if f.endswith(".get") and len(a) in (1, 2): return f"({f[:-4]}[{a[0]}] ?? {a[1] if len(a) > 1 else 'null'})"
        if f.endswith(".startswith"): return f"{f[:-11]}.startsWith({a[0]})"
        if f.endswith(".endswith"): return f"{f[:-9]}.endsWith({a[0]})"
        if f.endswith(".lower"): return f"{f[:-6]}.toLowerCase()"
        if f.endswith(".upper"): return f"{f[:-6]}.toUpperCase()"
        if f.endswith(".strip"): return f"{f[:-6]}.trim()"
        if f.endswith(".join") and len(a) == 1: return f"{a[0]}.join({f[:-5]})"
        if f[:1].isupper() and "." not in f:
            return f"new {f}({', '.join(a)})"
        return f"{f}({', '.join(a)})"

    def e_BinOp(self, n):
        if isinstance(n.op, ast.FloorDiv):
            return f"Math.floor({self.e(n.left)} / {self.e(n.right)})"
        return f"({self.e(n.left)} {BINOP.get(type(n.op), '?')} {self.e(n.right)})"

    def e_UnaryOp(self, n):
        op = {ast.Not: "!", ast.USub: "-", ast.UAdd: "+", ast.Invert: "~"}[type(n.op)]
        return f"{op}{self.e(n.operand)}" if not isinstance(n.operand, (ast.BinOp, ast.BoolOp, ast.Compare)) else f"{op}({self.e(n.operand)})"

    def e_BoolOp(self, n):
        op = " && " if isinstance(n.op, ast.And) else " || "
        return "(" + op.join(self.e(v) for v in n.values) + ")"

    def e_Compare(self, n):
        parts, left = [], n.left
        for op, right in zip(n.ops, n.comparators):
            L, R = self.e(left), self.e(right)
            if isinstance(op, ast.In): parts.append(f"{R}.includes({L})")
            elif isinstance(op, ast.NotIn): parts.append(f"!{R}.includes({L})")
            elif isinstance(op, (ast.Is, ast.IsNot)) and R == "null":
                parts.append(f"{L} {'==' if isinstance(op, ast.Is) else '!='} null")
            else: parts.append(f"{L} {CMP[type(op)]} {R}")
            left = right
        return parts[0] if len(parts) == 1 else "(" + " && ".join(parts) + ")"

    def e_IfExp(self, n): return f"({self.e(n.test)} ? {self.e(n.body)} : {self.e(n.orelse)})"
    def e_List(self, n): return "[" + ", ".join(self.e(x) for x in n.elts) + "]"
    e_Tuple = e_List
    def e_Set(self, n): return "new Set([" + ", ".join(self.e(x) for x in n.elts) + "])"
    def e_Dict(self, n): return "{" + ", ".join(f"[{self.e(k)}]: {self.e(v)}" if k is not None else f"...{self.e(v)}" for k, v in zip(n.keys, n.values)) + "}"
    def e_Lambda(self, n): return f"(({self.args(n.args)}) => {self.e(n.body)})"
    def e_Starred(self, n): return "..." + self.e(n.value)
    def e_NamedExpr(self, n): return f"({self.e(n.target)} = {self.e(n.value)})"
    def e_Await(self, n): return f"await {self.e(n.value)}"

    def e_JoinedStr(self, n):
        s = ""
        for v in n.values:
            if isinstance(v, ast.Constant): s += str(v.value).replace("`", "\\`")
            else: s += "${" + self.e(v.value) + "}"
        return "`" + s + "`"

    def _comp(self, n, wrap):
        g = n.generators[0]
        tgt = self.e(g.target) if not isinstance(g.target, ast.Tuple) else "[" + ", ".join(self.e(x) for x in g.target.elts) + "]"
        src = f"[...{self.e(g.iter)}]" if not isinstance(g.iter, ast.Call) else self.e(g.iter)
        conds = "".join(f".filter(({tgt}) => {self.e(c)})" for c in g.ifs)
        return wrap(f"{src}{conds}.map(({tgt}) => {self.e(n.elt)})")
    def e_ListComp(self, n): return self._comp(n, lambda x: x)
    def e_GeneratorExp(self, n): return self._comp(n, lambda x: x)
    def e_SetComp(self, n): return self._comp(n, lambda x: f"new Set({x})")


def apply_map(js, mapping):
    for pat, rep in mapping.get("replace", []):
        js = re.sub(pat, re.sub(r"\$(\d)", r"\\\1", rep), js)     # map uses JS-style $1 backrefs
    todo = {}
    prefixes = mapping.get("engine_prefixes", [])
    if prefixes:
        rx = re.compile(r"(?<![\w.])((?:%s)\.[A-Za-z_][\w.]*)" % "|".join(re.escape(p) for p in prefixes))
        lines = js.split("\n")
        for i, ln in enumerate(lines):
            hits = rx.findall(ln)
            if hits and "TODO-PORT" not in ln:
                for h in hits: todo[h] = todo.get(h, 0) + 1
                lines[i] = ln + f"  /* TODO-PORT engine: {', '.join(sorted(set(hits)))} */"
        js = "\n".join(lines)
    return js, todo


def main():
    argv = sys.argv[1:]
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__); return
    src = argv[0]
    mp = argv[argv.index("--map") + 1] if "--map" in argv else os.path.join(os.path.dirname(__file__), "ballistica_map.json")
    only = set(argv[argv.index("--only") + 1].split(",")) if "--only" in argv else None
    out = argv[argv.index("-o") + 1] if "-o" in argv else None
    tree = ast.parse(open(src, encoding="utf-8").read(), filename=src)    # parse only, never executed
    p = Porter(only)
    p.s_Module(tree)
    header = [f"// Machine draft ported from {os.path.basename(src)} by tools/port/py2js.py — REVIEW every TODO-PORT.",
              "const __range = (a, b, s = 1) => { if (b === undefined) { b = a; a = 0; } const r = []; for (let i = a; s > 0 ? i < b : i > b; i += s) r.push(i); return r; };", ""]
    mapping = json.load(open(mp)) if os.path.exists(mp) else {}
    js, todo = apply_map("\n".join(header + p.out), mapping)
    if out:
        open(out, "w").write(js + "\n")
    else:
        print(js)
    n_lines = js.count("\n") + 1
    n_todo = js.count("TODO-PORT") - 1
    print(f"[py2js] {src}: {n_lines} JS lines, {n_todo} TODO-PORT marks", file=sys.stderr)
    for k, v in sorted(todo.items(), key=lambda kv: -kv[1])[:25]:
        print(f"[py2js]   unmapped engine call {k} x{v}", file=sys.stderr)


if __name__ == "__main__":
    main()
