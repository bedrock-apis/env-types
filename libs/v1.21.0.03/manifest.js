//@ts-check
import { build as sBuild } from '../v1.20.1.02/manifest.js';
export { finalize, append } from '../v1.20.1.02/manifest.js';

/** @param {import("../../scripts/build").Build} b  */
export function build(b) {
    sBuild(b);
    ['es2020.bigint'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));
    ['es2022.string', 'es2022.object', 'es2022.array'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));
    ['es2023.array'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    b.remove('BigInt.toLocaleString');

    b.remove('BigInt64Array.valueOf');
    b.remove('BigUint64Array.valueOf');

    for (const typed of [
        'Array',
        'Int8Array',
        'Uint8Array',
        'Uint8ClampedArray',
        'Int16Array',
        'Uint16Array',
        'Int32Array',
        'Uint32Array',
        'Float16Array',
        'Float32Array',
        'Float64Array',
        'BigInt64Array',
        'BigUint64Array',
    ]) {
        b.remove(typed + '.toReversed');
        b.remove(typed + '.toSpliced');
        b.remove(typed + '.toSorted');
        b.remove(typed + '.with');
    }
}
