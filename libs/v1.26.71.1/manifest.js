//@ts-check
import { build as sBuild } from '../v1.26.0.2/manifest.js';
export { finalize } from '../v1.26.0.2/manifest.js';

/** @param {import("../../scripts/build").Build} b  */
export function build(b) {
    sBuild(b);
    b.include('libs/typescript/lib.es2025.iterator.d.ts', 'module');
    ['es2024.arraybuffer', 'es2024.regexp', 'es2024.sharedmemory'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));
    ['es2025.collection', 'es2025.float16', 'es2025.promise', 'es2025.regexp'].forEach((_) =>
        b.include('libs/typescript/lib.' + _ + '.d.ts'),
    );
    ['es2026.error', 'es2026.iterator', 'es2026.math', 'es2026.collection', 'es2026.typedarrays'].forEach((_) =>
        b.include('libs/typescript/lib.' + _ + '.d.ts'),
    );

    b.include('libs/typescript/lib.es2026.json.d.ts', 'module');

    b.remove('Float16Array.valueOf');
}

/** @param {import("../../scripts/build").Build} b  */
export function append(b) {
    b.append('libs/v1.20.1.02/fixups.d.ts');
    b.append('libs/v1.26.71.1/quick.d.ts');
}
