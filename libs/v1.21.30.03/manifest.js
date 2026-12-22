//@ts-check
import { build as sBuild } from '../v1.21.0.03/manifest.js';
export { finalize } from '../v1.21.0.03/manifest.js';

/** @param {import("../../scripts/build").Build} b  */
export function build(b) {
    sBuild(b);
    ['es2022.Regexp'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));
    ['es2023.array'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    //"ES2022.Regexp",
    ['es2024.Object', 'es2024.Collection', 'es2024.Promise', 'es2024.String'].forEach((_) =>
        b.include('libs/typescript/lib.' + _ + '.d.ts'),
    );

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
        b.restore(typed + '.toReversed');
        b.restore(typed + '.toSpliced');
        b.restore(typed + '.toSorted');
        b.restore(typed + '.with');
    }
}

/** @param {import("../../scripts/build").Build} b  */
export function append(b) {
    b.append('libs/v1.20.1.02/fixups.d.ts');
    b.append('libs/v1.21.30.03/quick.d.ts');
}
