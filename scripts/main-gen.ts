import { install } from './bds';
import { SpecificVersionOptions } from '@bedrock-apis/bds-utils';
import { exit } from 'node:process';
import consola from 'consola';
import { lstat, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import manifest from '../libs/inject_pack/manifest.json' with { type: 'json' };
import { existsSync } from 'node:fs';
import { APIMessage, BEGIN_MARK, END_MARK, getMessageIterator } from './shared';
import { Readable } from 'node:stream';
import { Emitter } from './check-types';
import { fileURLToPath } from 'node:url';

function formatEntry(entry?: APIMessage['entries'][string]): string {
    if (!entry) return '';

    const info: string[] = [];

    if (entry.kind === 'accessor') {
        if (entry.getter) info.push('getter');
        if (entry.setter) info.push('setter');
    }

    if (entry.configurable !== undefined) info.push(`c=${entry.configurable}`);
    if (entry.enumerable !== undefined) info.push(`e=${entry.enumerable}`);
    if (entry.writable !== undefined) info.push(`w=${entry.writable}`);
    if (entry.type !== undefined) info.push(`t=${entry.type}`);
    if (entry.functionName !== undefined) info.push(`fN=${JSON.stringify(entry.functionName)}`);
    if (entry.functionLength !== undefined) info.push(`fL=${entry.functionLength}`);

    if (entry.parent) info.push(entry.parent);

    return info.length > 0 ? `// ${info.join('; ')}` : '';
}

async function generate(version: SpecificVersionOptions['version'], is_preview: boolean): Promise<void> {
    consola.info(`Running generative procedure for v${version}`);
    await using installation = await install(version, is_preview);
    if (installation == null) {
        consola.error(`Installation unavailable`);
        exit(1);
    }

    const root = installation.directory;
    const dev_packs = join(root, 'development_behavior_packs');
    if (!existsSync(dev_packs)) {
        consola.info('Creating ' + dev_packs);
        await mkdir(dev_packs);
    }

    const pack = join(dev_packs, 'pack');
    if (!existsSync(pack)) {
        const linkExists = await lstat(pack).then(
            () => true,
            () => false,
        );
        if (linkExists) await rm(pack);

        consola.info('Registering pack ' + pack);
        await symlink(fileURLToPath(import.meta.resolve('../libs/inject_pack/')), pack, 'junction');
    }

    let word = await installation.worlds.get('generator');
    if (!word) {
        consola.info('Creating new world with proper experiments');
        word = await installation.worlds.create('generator', {
            behavior_packs: [{ uuid: manifest.header.uuid, version: manifest.header.version as unknown as string }],
            experiments: ['gametest'],
            resource_packs: [],
        });
    }

    consola.log(`Setting generator ${word.levelName} as active in server.properties`);
    installation.worlds.setActive(word);
    installation.properties.set('content-log-console-output-enabled', true);
    installation.properties.set('content-log-level', 'verbose');
    installation.properties.set('enable-lan-visibility', false);
    installation.properties.set('online-mode', false);
    installation.properties.set('server-ip', '127.0.0.1');
    installation.properties.set('allow-list', false);

    consola.info(`Running BDS executable`);
    const run = await installation.run([]);
    run.enabledOutputRedirection();

    const stdout = Readable.toWeb(run.process.stdout) as ReadableStream<BufferSource>;
    const iterator = getMessageIterator(stdout.pipeThrough(new TextDecoderStream()), BEGIN_MARK, END_MARK);
    const message1 = await iterator.next();
    await run.stop(false);

    consola.info(`BDS executable finished. . .`);
    if (message1.done) {
        consola.error('Missing message, failed to obtain script data');
        return;
    }

    const { all, entries } = JSON.parse(message1.value) as APIMessage;
    all.sort();

    dumps.set(version, new Set(all));

    const source = all.map((_: string) => `${_};`.padEnd(60) + formatEntry(entries[_]) + '\n');
    await Promise.all([
        writeFile(join('checks', `v${version}_.ts`), source.join('')),
        writeFile(join('checks', `v${version}_ex.ts`), new Emitter({ all, entries }).emitFullCheck()),
    ]);
}

/**
 * 
      "1.26.0.2",
      "1.26.1.1",
      "1.26.2.1",
      "1.26.3.1",
      "1.26.10.4",
      "1.26.11.1",
      "1.26.12.2",
      "1.26.13.1",
      "1.26.14.1",
      "1.26.20.4",
      "1.26.20.5",
      "1.26.21.1",
      "1.26.22.1",
      "1.26.23.1",
      "1.26.30.5",
      "1.26.31.1",
      "1.26.32.2",
      "1.26.33.1",
      "1.26.33.2",
      "1.26.34.3",
      "1.26.36.1",
      "1.26.40.8",
      "1.26.42.1",
      "1.26.43.1",
      "1.26.44.3",
      "1.26.45.1",
      "1.26.51.1",
      "1.26.52.3",
      "1.26.60.6",
      "1.26.61.1",
      "1.26.62.1",
      "1.26.63.1",
      "1.26.65.1",
      "1.26.66.1",
      "1.26.70.3",
      "1.26.71.1"
 */

const dumps = new Map<string, Set<string>>();
dumps.set('0.0.0.0', new Set());

////////// STABLE /////////////////
for (const v of [
    // We can't run older versions as BDS didn't support logging to stdout at that time
    '1.20.1.02',
    // globalThis.BigInt
    '1.21.0.03',
    // globalThis.Map.groupBy - removed __date_clock
    '1.21.30.03',
    // globalThis.FinalizationRegistry
    '1.26.0.2',
    // globalThis.Iterator
    '1.26.71.1',
])
    await generate(v, false);

let previous = dumps.get('0.0.0.0')!;
for (const [version, current] of dumps) {
    const added = current.difference(previous);
    const removed = previous.difference(current);
    if (added.size || removed.size)
        consola.info(`Changes in v${version}`, {
            added: [...added].sort(),
            removed: [...removed].sort(),
        });
    previous = current;
}
