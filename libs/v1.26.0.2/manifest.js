//@ts-check
import { build as sBuild } from '../v1.21.30.03/manifest.js';
export { finalize, append } from '../v1.21.30.03/manifest.js';

/** @param {import("../../scripts/build").Build} b  */
export function build(b) {
    sBuild(b);
    ['es2021.weakref'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));
}
