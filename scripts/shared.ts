export type APIEntry = {
    path: string;
    parent: string | null;
    kind?: 'data' | 'accessor';
    configurable?: boolean;
    enumerable?: boolean;
    writable?: boolean;
    getter?: boolean;
    setter?: boolean;
    type?: string;
    functionName?: string;
    functionLength?: number;
};
export type APIMessage = { all: string[]; entries: Record<string, APIEntry> };
export async function waitForPromise(task: Promise<unknown>, delay: number): Promise<void> {
    const { promise, resolve } = Promise.withResolvers<void>();
    let id: ReturnType<typeof setTimeout> | null = setTimeout(() => ((id = null), resolve()), delay);
    promise.then(() => (id !== null ? clearTimeout(id) : null));
    await Promise.any([task, promise]);
}
export function delay(ms: number): Promise<void> {
    return new Promise((res) => setTimeout(res, ms));
}

export const BEGIN_MARK = '---BEGIN---';
export const END_MARK = '---END---';

export function log(message: string): void {
    console.error(`${BEGIN_MARK}${message}${END_MARK}`);
}

export async function* getMessageIterator(
    stream: ReadableStream<string>,
    messageBegin: string,
    messageEnd: string,
): AsyncGenerator<string> {
    const reader = stream.getReader();
    let buffer = '';
    let messageParts: string[] | null = null;

    while (true) {
        const { done, value } = await reader.read();
        if (!done) buffer += value;

        while (true) {
            if (messageParts === null) {
                const beginIndex = buffer.indexOf(messageBegin);
                if (beginIndex === -1) {
                    const suffixLength = getPartialMarkerLength(buffer, messageBegin);
                    buffer = buffer.slice(buffer.length - suffixLength);
                    break;
                }

                buffer = buffer.slice(beginIndex + messageBegin.length);
                messageParts = [];
            }

            const endIndex = buffer.indexOf(messageEnd);
            if (endIndex === -1) {
                const suffixLength = getPartialMarkerLength(buffer, messageEnd);
                messageParts.push(buffer.slice(0, buffer.length - suffixLength));
                buffer = buffer.slice(buffer.length - suffixLength);
                break;
            }

            messageParts.push(buffer.slice(0, endIndex));
            yield messageParts.join('');
            messageParts = null;
            buffer = buffer.slice(endIndex + messageEnd.length);
        }

        if (done) {
            reader.releaseLock();
            return;
        }
    }

    // HELPER
    function getPartialMarkerLength(buffer: string, marker: string): number {
        for (let length = Math.min(marker.length - 1, buffer.length); length > 0; length--) {
            if (buffer.endsWith(marker.slice(0, length))) return length;
        }
        return 0;
    }
}
