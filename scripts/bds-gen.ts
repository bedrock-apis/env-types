import { platform } from 'node:process';
import { Installation, getLatestDownloadLink, getSpecificDownloadLinkOSS, DisposableMode } from '@bedrock-apis/bds-utils';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { text } from 'node:stream/consumers';

const temp = '.temp';
const generatedDirectory = 'test';
const generatedSource = join(generatedDirectory, 'gen.ts');

const sortByName = (source: string): string => source.split(/\r?\n/).filter(Boolean).sort().join('\n');

const getVersionFromLink = (link: string): string => {
    const match = link.match(/bedrock-server-(.+)\.zip$/);
    if (!match) throw new ReferenceError(`Could not determine BDS version from link: ${link}`);
    return match[1];
};

const createChangelog = (version: string, previous: string, current: string): string => {
    const previousLines = new Set(previous.split(/\r?\n/).filter(Boolean));
    const currentLines = new Set(current.split(/\r?\n/).filter(Boolean));
    const added = currentLines.difference(previousLines);
    const removed = previousLines.difference(currentLines);
    const sections = [`# ${version}`];

    if (added.size) sections.push('```js\n/// add\n' + Array.from(removed).sort().join('\n') + '\n```');
    if (removed.size) sections.push('```js\n/// remove\n' + Array.from(removed).sort().join('\n') + '\n```');
    if (!added.size && !removed.size) sections.push('No globalThis changes.');

    return sections.join('\n\n') + '\n';
};

export async function dump(version?: string, preview = true): Promise<void> {
    if (version && !/^\d+\.\d+\.\d+\.\d+$/.test(version)) throw new RangeError(`Invalid BDS version: ${version}`);

    const options = { platform: platform as 'win32', preview };
    const link = version ? await getSpecificDownloadLinkOSS({ ...options, version }) : await getLatestDownloadLink(options);

    if (!link)
        throw new ReferenceError(
            version ? `Failed to obtain download link for BDS ${version}` : 'Failed to obtain download link for latest BDS',
        );

    const resolvedVersion = version ?? getVersionFromLink(link);
    const name = link.substring(link.lastIndexOf('/') + 1);
    const installationPath = resolve(temp, name);
    if (!existsSync(temp)) await mkdir(temp, { recursive: true });
    if (!existsSync(installationPath)) await mkdir(installationPath);

    let firstTime = false;
    await using installation = await Installation.From({ directory: installationPath, disposableMode: DisposableMode.StopRunningServes });
    if (!installation.getExecutableFile()) {
        await installation.install(link);
        firstTime = true;
    }

    await rm(join(installation.directory, 'development_behavior_packs'), { recursive: true }).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;
    });
    const rsc = await installation.data.import('behavior_pack');

    installation.config.setAllowed(['@minecraft/server-net']);
    await installation.worlds.clear();
    const world = await installation.worlds.create('level_data', { behavior_packs: rsc, experiments: ['gametest'], resource_packs: [] });

    installation.properties.set('level-name', world.levelName);
    installation.properties.set('content-log-console-output-enabled', true);
    const serverProcess = await installation.run([]);
    serverProcess.enabledOutputRedirection();
    const task = text(serverProcess.process.stdout);
    await new Promise((resolve) => setTimeout(resolve, firstTime ? 5_000 : 2_000));
    await serverProcess.stop(false);
    const output = await task;
    console.log(output);
    const match = output.match(/---([\s\S]*?)---/);
    if (!match) throw new ReferenceError('BDS output did not contain the generated source');
    const data = JSON.parse(match[1]) as { src?: unknown };
    if (typeof data.src !== 'string') throw new TypeError('BDS output did not contain a string source');
    console.log(data);

    const previous = existsSync(generatedSource) ? await readFile(generatedSource, 'utf8') : '';
    const current = sortByName(data.src);
    const versionedSource = join(generatedDirectory, `gen-${resolvedVersion}.ts`);
    const versionedChangelog = `CHANGELOG-${resolvedVersion}.md`;
    const changelog = createChangelog(resolvedVersion, previous, current);

    await mkdir(generatedDirectory, { recursive: true });
    await writeFile(generatedSource, current);
    await writeFile(versionedSource, current);
    await writeFile('CHANGELOG.md', changelog);
    await writeFile(versionedChangelog, changelog);
}

await dump();
