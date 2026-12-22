import { DisposableMode, getSpecificDownloadLinkOSS, Installation } from '@bedrock-apis/bds-utils';
import { join } from 'node:path';
import { platform } from 'node:process';
import consola from 'consola';
const log = consola.withTag('Installation');

export const BDS_CACHE = '.bds-cache';

export async function install(version: string, is_preview: boolean): Promise<Installation | null> {
    const installation = await Installation.From({ directory: join(BDS_CACHE, version), disposableMode: DisposableMode.StopRunningServes });

    if (installation.getExecutableFile()) {
        log.success(`Bedrock dedicated server installation is cached, version: v${version}, preview: ${is_preview}`);
        return installation;
    }

    log.info(`Uncached installation, version: v${version}, preview?: ${is_preview}`);
    const link = await getSpecificDownloadLinkOSS({ platform: platform, preview: is_preview, version: version });

    if (!link) {
        log.error(`Failed to resolve installation link for version: v${version}, preview: ${is_preview}`);
        return null;
    }

    log.info(`Downloading installation, version: v${version}, preview?: ${is_preview}`);
    const result = await installation.install(link).catch(() => null);
    if (!result) {
        console.error(`Failed to install version: v${version}, preview: ${is_preview}`);
    }

    log.success(`Successfully installed at ${installation.getExecutableFile()}, version: v${version}, preview: ${is_preview}`);
    return result;
}
