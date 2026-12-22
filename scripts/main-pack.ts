import { APIEntry, APIMessage, log } from './shared';
import artificial from '../libs/v1.20.1.02/artificial.json' with { type: 'json' };

const all: string[] = artificial;
const recursion = new Map<object, APIEntry>();
const entries = new Map<string, APIEntry>();

function getDescriptorEntry(path: string, descriptor: PropertyDescriptor): APIEntry {
    const entry: APIEntry = {
        path,
        parent: null,
        configurable: descriptor.configurable ?? false,
        enumerable: descriptor.enumerable ?? false,
    };

    if (Reflect.has(descriptor, 'get') || Reflect.has(descriptor, 'set')) {
        entry.kind = 'accessor';
        entry.getter = typeof descriptor.get === 'function';
        entry.setter = typeof descriptor.set === 'function';
    } else {
        entry.kind = 'data';
        entry.writable = descriptor.writable ?? false;
        entry.type = typeof descriptor.value;

        if (typeof descriptor.value === 'function') {
            const nameDescriptor = Reflect.getOwnPropertyDescriptor(descriptor.value, 'name');
            if (nameDescriptor && Reflect.has(nameDescriptor, 'value') && typeof nameDescriptor.value === 'string') {
                entry.functionName = nameDescriptor.value;
            }

            const lengthDescriptor = Reflect.getOwnPropertyDescriptor(descriptor.value, 'length');
            if (lengthDescriptor && Reflect.has(lengthDescriptor, 'value') && typeof lengthDescriptor.value === 'number') {
                entry.functionLength = lengthDescriptor.value;
            }
        }
    }

    return entry;
}

function dumpAccess(object: unknown, path: string, descriptor?: PropertyDescriptor): void {
    if (!object) return;
    if (typeof object === 'function' && !object.prototype) return;
    if (recursion.has(object)) return;
    const entry = descriptor ? getDescriptorEntry(path, descriptor) : { path, parent: null };
    recursion.set(object, entry);
    entries.set(path, entry);
    const keys = Reflect.ownKeys(object);
    for (const key of keys) {
        if (typeof key !== 'string') continue;
        const p = `${path}.${key}`;
        all.push(p);
        const meta: TypedPropertyDescriptor<unknown> = Reflect.getOwnPropertyDescriptor(object, key)!;
        const propertyEntry = getDescriptorEntry(p, meta);
        entries.set(p, propertyEntry);
        if (Reflect.has(meta, 'value')) {
            const v = meta.value;
            if (v && (typeof v == 'object' || typeof v == 'function')) dumpAccess(v, p, meta);
        }
    }
}

function safeCopy(target: object, source: object): void {
    const descriptors = Object.getOwnPropertyDescriptors(source);
    for (const key of Reflect.ownKeys(target)) {
        delete descriptors[key as keyof typeof descriptors];
    }

    Object.defineProperties(target, descriptors);
}

/// Artificial dump, we need to print TypedArray properties and flat them directly on TypedArray variants
const TypedArray = Reflect.getPrototypeOf(Uint8Array) as new () => Array<number | bigint>;
for (const any_key of Object.getOwnPropertyNames(globalThis)) {
    const data = Reflect.get(globalThis, any_key);
    if (typeof data !== 'function' || Reflect.getPrototypeOf(data) !== TypedArray) continue;

    safeCopy(data, TypedArray);
    safeCopy(data.prototype, TypedArray.prototype);
}

dumpAccess(globalThis, 'globalThis');

for (const [o, entry] of recursion.entries()) {
    const proto = Reflect.getPrototypeOf(o);
    if (proto && recursion.has(proto)) entry.parent = recursion.get(proto)!.path;
}

log(
    JSON.stringify({
        all: all,
        entries: Object.fromEntries(entries),
    } satisfies APIMessage),
);
