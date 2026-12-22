//@ts-check

/** @param {import("../../scripts/build").Build} b  */
export function build(b) {
    b.include('libs/typescript/lib.es5.d.ts');

    [
        'es2015.core',
        'es2015.collection',
        'es2015.iterable',
        'es2015.generator',
        'es2015.promise',
        'es2015.proxy',
        'es2015.reflect',
        'es2015.symbol',
        'es2015.symbol.wellknown',
    ].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    ['es2016.array.include'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    ['es2017.arraybuffer', 'es2017.date', 'es2017.object', 'es2017.sharedmemory', 'es2017.string', 'es2017.typedarrays'].forEach((_) =>
        b.include('libs/typescript/lib.' + _ + '.d.ts'),
    );

    ['es2018.asynciterable', 'es2018.asyncgenerator', 'es2018.promise', 'es2018.regexp'].forEach((_) =>
        b.include('libs/typescript/lib.' + _ + '.d.ts'),
    );

    ['es2019.array', 'es2019.object', 'es2019.string', 'es2019.symbol'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    ['es2020.promise', 'es2020.symbol.wellknown', 'es2020.string'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    ['es2021.string', 'es2021.promise'].forEach((_) => b.include('libs/typescript/lib.' + _ + '.d.ts'));

    b.remove('Intl');
    b.remove('Atomics');
    b.remove('Number.toLocaleString');
    b.remove('Date.toLocaleString');
    b.remove('Date.toLocaleDateString');
    b.remove('Date.toLocaleTimeString');

    b.remove('Int8Array.valueOf');
    b.remove('Uint8Array.valueOf');
    b.remove('Uint8ClampedArray.valueOf');
    b.remove('Int16Array.valueOf');
    b.remove('Uint16Array.valueOf');
    b.remove('Int32Array.valueOf');
    b.remove('Uint32Array.valueOf');
    b.remove('Float32Array.valueOf');
    b.remove('Float64Array.valueOf');

    // Capture group properties ($1 - $9)
    b.remove('RegExpConstructor.$1');
    b.remove('RegExpConstructor.$2');
    b.remove('RegExpConstructor.$3');
    b.remove('RegExpConstructor.$4');
    b.remove('RegExpConstructor.$5');
    b.remove('RegExpConstructor.$6');
    b.remove('RegExpConstructor.$7');
    b.remove('RegExpConstructor.$8');
    b.remove('RegExpConstructor.$9');

    // Legacy input, match, and context properties
    b.remove('RegExpConstructor.input');
    b.remove('RegExpConstructor.$_');
    b.remove('RegExpConstructor.lastMatch');
    b.remove('RegExpConstructor.$&');
    b.remove('RegExpConstructor.lastParen');
    b.remove('RegExpConstructor.$+');
    b.remove('RegExpConstructor.leftContext');
    b.remove('RegExpConstructor.$`');
    b.remove('RegExpConstructor.rightContext');
    b.remove("RegExpConstructor.$'");
}
/** @param {import("../../scripts/build").Build} b  */
export function append(b) {
    b.append('libs/v1.20.1.02/fixups.d.ts');
    b.append('libs/v1.20.1.02/quick.d.ts');
}
/**@param {string} data */
export function finalize(data) {
    return data;
}
