// The test hooks of the `jsc` shell that the cases use, and the lines that a case prints. `run.mjs` reads these lines.
declare const print: (...a: unknown[]) => void;
declare const numberOfDFGCompiles: (f: unknown) => number;
declare const reoptimizationRetryCount: (f: unknown) => number;
declare const describe: (v: unknown) => string;
declare const readFile: (path: string, mode: 'binary') => Uint8Array;

/** Prints how often JavaScriptCore compiled `f` with an optimizing tier and how often it threw that code away. */
export function report(name: string, f: Function) {
    print('JSC ' + JSON.stringify({name, compiles: numberOfDFGCompiles(f), reoptimizations: reoptimizationRetryCount(f)}));
}

/** Prints a failed assertion of a case. */
export function check(ok: unknown, message: string) {
    if (!ok) print('JSC-FAIL ' + message);
}

/** Prints the last line of a case: a case that stops before it failed. */
export const done = () => print('JSC-DONE');

/** The structure (the hidden class) of an object, as the shell's `describe` gives it. */
export const structureOf = (v: unknown) => /StructureID: (\d+)/.exec(describe(v))?.[1];

/** The bytes of a file, by a path from the root of the repository, where `run.mjs` starts the shell. */
export const bytesOf = (path: string) => readFile(path, 'binary');
