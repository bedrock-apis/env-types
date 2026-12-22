import { defineConfig } from 'rolldown';

export default defineConfig([
    {
        external: /^(node:|@|consola|ts-morph)/,
        input: {
            'main-gen': 'scripts/main-gen.ts',
            'main-pack': 'scripts/main-pack.ts',
            build: 'scripts/build/main.ts',
        },
        output: { cleanDir: true, dir: 'dist' },
    },
    { input: 'scripts/main-pack.ts', output: { cleanDir: true, file: 'libs/inject_pack/scripts/index.js', esModule: true } },
]);
