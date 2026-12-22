import type { APIEntry, APIMessage } from './shared';

export class Emitter {
    public readonly utils: Utils;
    public constructor(message: APIMessage) {
        this.utils = new Utils(message);
    }

    public emitFullCheck(): string {
        const printer = new CodePrinter('   ');

        printer.line(`
export {};
type KeysOf<T> = Extract<keyof T, string>;
type AssertNever<T extends never> = T;

`);
        let id = 0;
        for (const value of this.utils.values()) {
            id += 1;
            if (value.setter || value.getter) continue;
            if (value.path === 'globalThis.globalThis') continue;
            if (value.typeOf !== 'object' && value.typeOf !== 'function') continue;

            const isConstructor = value.typeOf === 'function' && value.keys.has('prototype');
            if (value.typeOf === 'function') if (!isConstructor) continue;

            printer.comment(value.path);
            printer.line(`type StaticKeyId${id} = KeysOf<${Utils.getTypeExpression(value.path)}>;`);
            const keys = value.keys.size
                ? Array.from(value.keys)
                      .map((e) => `'${e}'`)
                      .join(' | ')
                : 'never';

            const inheritedKeys = value.getInheritedKeys();

            let iKeys = inheritedKeys.size
                ? Array.from(inheritedKeys)
                      .map((e) => `'${e}'`)
                      .join(' | ')
                : 'never';

            if (value.path.endsWith('Iterator.prototype')) {
                iKeys += " | 'throw' | 'next' | 'return' /* abstract hardcoded methods in favor of types*/";
            }

            printer.line(`type RuntimeOwnKeysId${id} = ${keys};`);
            printer.line(`type RuntimeProtoKeysId${id} = ${iKeys};`);

            var extracts = 'never';
            if (isConstructor) extracts += " | 'name' | 'length'";
            if (value.typeOf === 'object') {
                if (value.path.endsWith('.prototype') && !value.path.endsWith('Object.prototype')) extracts += " | 'constructor'";
            }
            printer.line(`type RuntimeKeysId${id} = Exclude<RuntimeOwnKeysId${id} | RuntimeProtoKeysId${id}, ${extracts}>;`);

            printer.line(`type ExtraTypes${id} = AssertNever<Exclude<StaticKeyId${id}, RuntimeKeysId${id}>>;`);
            printer.line(`type MissingTypes${id} = AssertNever<Exclude<RuntimeKeysId${id}, StaticKeyId${id}>>;`);
            printer.line();
        }

        return printer.toString();
    }
}

export class MetaObjectInstance {
    public readonly path: string;
    public readonly name: string;

    /** Original metadata from the runtime dump. */
    public readonly meta: Readonly<APIEntry>;

    /** Runtime typeof information. */
    public readonly typeOf: string;

    /** The original reported type, if available. */
    public readonly type: string | undefined;

    /** The direct [[Prototype]] reference. */
    public readonly parent: MetaObjectInstance | null;

    /** The original prototype path. */
    public readonly parentPath: string | null;

    /** Own runtime property names. */
    public readonly keys: ReadonlySet<string>;

    /** Object/function properties reachable directly through own properties. */
    private readonly _objects = new Map<string, MetaObjectInstance>();

    /** TypeScript expression representing this object's static type. */
    public readonly typeExpression: string;

    /** TypeScript expression representing this object's own declared keys. */
    public readonly keysTypeExpression: string;

    /** TypeScript expression representing all inherited declared keys. */
    public readonly prototypeKeysTypeExpression: string;

    public readonly kind: APIEntry['kind'];
    public readonly configurable: boolean | undefined;
    public readonly enumerable: boolean | undefined;
    public readonly writable: boolean | undefined;
    public readonly getter: boolean | undefined;
    public readonly setter: boolean | undefined;
    public readonly functionName: string | undefined;
    public readonly functionLength: number | undefined;

    public constructor(path: string, meta: APIEntry, keys: Iterable<string>, parent: MetaObjectInstance | null, typeExpression: string) {
        this.path = path;
        this.name = path.slice(path.lastIndexOf('.') + 1);

        this.meta = Object.freeze({ ...meta });

        this.type = meta.type;
        this.typeOf = meta.type ?? (meta.functionName !== undefined || meta.functionLength !== undefined ? 'function' : 'object');

        this.kind = meta.kind;
        this.configurable = meta.configurable;
        this.enumerable = meta.enumerable;
        this.writable = meta.writable;
        this.getter = meta.getter;
        this.setter = meta.setter;
        this.functionName = meta.functionName;
        this.functionLength = meta.functionLength;

        this.parent = parent;
        this.parentPath = parent?.path ?? null;

        this.keys = new Set(keys);

        this.typeExpression = typeExpression;
        this.keysTypeExpression = `StringKeys<${typeExpression}>`;

        // Build the complete TypeScript prototype-key expression.
        this.prototypeKeysTypeExpression = parent
            ? [parent.keysTypeExpression, parent.prototypeKeysTypeExpression].filter((expression) => expression !== 'never').join(' | ') ||
              'never'
            : 'never';
    }

    /** Returns an object/function referenced by an own property. */
    public get(key: string): MetaObjectInstance | undefined {
        return this._objects.get(key);
    }

    /** All direct object/function properties. */
    public get objects(): ReadonlyMap<string, MetaObjectInstance> {
        return this._objects;
    }

    public has(key: string): boolean {
        return this.keys.has(key);
    }

    /** @internal Used by Utils after all instances have been created. */
    public linkObject(key: string, value: MetaObjectInstance): void {
        this._objects.set(key, value);
    }

    // oxlint-disable-next-line no-unused-private-class-members
    private *getKeysForChild(): Generator<string> {
        if (this.path.endsWith('Object.prototype')) return;
        yield* this.keys;
        if (this.parent) yield* this.parent.getKeysForChild();
    }

    public getInheritedKeys(): ReadonlySet<string> {
        if (!this.parent) return new Set();
        return new Set(this.parent.getKeysForChild());
    }
}

export class Utils {
    private instances = new Map<string, MetaObjectInstance>();

    public constructor(message?: APIMessage) {
        if (message) this.load(message);
    }

    // ----------------------------------------------------------
    // Static helpers
    // ----------------------------------------------------------

    public static compareStrings(a: string, b: string): number {
        return a < b ? -1 : a > b ? 1 : 0;
    }

    public static splitPath(path: string): string[] {
        const parts = path.split('.');

        if (parts[0] !== 'globalThis' || parts.some((part) => part.length === 0)) {
            throw new Error(`Invalid global path: ${path}`);
        }

        return parts;
    }

    public static getParentPath(path: string): string | null {
        const index = path.lastIndexOf('.');
        return index === -1 ? null : path.slice(0, index);
    }

    public static getName(path: string): string {
        return path.slice(path.lastIndexOf('.') + 1);
    }

    public static joinPath(parent: string, key: string): string {
        return `${parent}.${key}`;
    }

    public static getTypeExpression(path: string): string {
        const parts = this.splitPath(path);

        if (parts.length === 1) {
            return 'typeof globalThis';
        }

        return `(typeof globalThis)${parts
            .slice(1)
            .map((key) => `[${JSON.stringify(key)}]`)
            .join('')}`;
    }

    public static inferTypeOf(entry: APIEntry): string {
        if (entry.type !== undefined) return entry.type;

        if (entry.functionName !== undefined || entry.functionLength !== undefined) {
            return 'function';
        }

        return 'object';
    }

    // ----------------------------------------------------------
    // Loading / processing
    // ----------------------------------------------------------

    public load(message: APIMessage): this {
        const { all, entries } = message;

        // Collect every known path, including object paths that
        // might not have appeared in the all array.
        const paths = new Set<string>([...all, ...Object.keys(entries)]);

        // Build the own-key index.
        const ownKeys = new Map<string, Set<string>>();

        for (const path of paths) {
            if (path !== 'globalThis' && !path.startsWith('globalThis.')) {
                continue;
            }

            const parts = Utils.splitPath(path);

            if (parts.length === 1) continue;

            const key = parts.pop()!;
            const parentPath = parts.join('.');

            let keys = ownKeys.get(parentPath);

            if (!keys) {
                keys = new Set();
                ownKeys.set(parentPath, keys);
            }

            keys.add(key);
        }

        // Build instances locally so failed loads don't corrupt
        // the currently loaded index.
        const instances = new Map<string, MetaObjectInstance>();
        const resolving = new Set<string>();

        // Recursively construct prototype parents first.
        const create = (path: string): MetaObjectInstance => {
            const cached = instances.get(path);

            if (cached) return cached;

            if (resolving.has(path)) {
                throw new Error(`Circular prototype chain detected: ${path}`);
            }

            const entry = entries[path];

            if (!entry) {
                throw new Error(`Missing metadata for object: ${path}`);
            }

            if (entry.path !== path) {
                throw new Error(`Metadata path mismatch: ${path} !== ${entry.path}`);
            }

            resolving.add(path);

            try {
                const parent = entry.parent === null ? null : create(entry.parent);

                const instance = new MetaObjectInstance(
                    path,
                    entry,
                    [...(ownKeys.get(path) ?? [])].sort(Utils.compareStrings),
                    parent,
                    Utils.getTypeExpression(path),
                );

                instances.set(path, instance);

                return instance;
            } finally {
                resolving.delete(path);
            }
        };

        // Create every discovered object/function.
        for (const path of Object.keys(entries)) {
            create(path);
        }

        // Link direct object/function properties.
        // This is separate from prototype linking because
        // properties and [[Prototype]] are different relationships.
        for (const instance of instances.values()) {
            for (const key of instance.keys) {
                const childPath = Utils.joinPath(instance.path, key);
                const child = instances.get(childPath);

                if (child) {
                    instance.linkObject(key, child);
                }
            }
        }

        // Commit the completed index.
        this.instances = instances;

        return this;
    }

    // ----------------------------------------------------------
    // Public API
    // ----------------------------------------------------------

    /** Returns an object/function or throws if it doesn't exist. */
    public get(path: string): MetaObjectInstance {
        const instance = this.instances.get(path);

        if (!instance) {
            throw new Error(`Unknown object: ${path}`);
        }

        return instance;
    }

    /** Optional lookup. */
    public find(path: string): MetaObjectInstance | undefined {
        return this.instances.get(path);
    }

    public has(path: string): boolean {
        return this.instances.has(path);
    }

    public get size(): number {
        return this.instances.size;
    }

    public values(): IterableIterator<MetaObjectInstance> {
        return this.instances.values();
    }

    public paths(): IterableIterator<string> {
        return this.instances.keys();
    }

    public clear(): void {
        this.instances.clear();
    }
}

export class CodePrinter {
    private readonly lines: string[] = [];
    private indentation = 0;

    public constructor(private readonly indentText = '    ') {}

    public line(value = ''): this {
        if (value.length === 0) {
            return this.blank();
        }

        for (const part of value.split('\n')) {
            this.lines.push(this.indentText.repeat(this.indentation) + part);
        }

        return this;
    }

    public blank(): this {
        if (this.lines.at(-1) !== '') {
            this.lines.push('');
        }

        return this;
    }

    public indent(callback: (printer: this) => void): this {
        this.indentation++;

        try {
            callback(this);
        } finally {
            this.indentation--;
        }

        return this;
    }

    public block(header: string, callback: (printer: this) => void, closing = '}'): this {
        this.line(`${header} {`);
        this.indent(callback);
        this.line(closing);

        return this;
    }

    public comment(value: string): this {
        return this.line(`// ${value}`);
    }

    public type(name: string, expression: string): this {
        return this.line(`type ${name} = ${expression};`);
    }

    public stringUnion(name: string, values: Iterable<string>): this {
        const items = [...new Set(values)].sort();

        if (items.length === 0) {
            return this.type(name, 'never');
        }

        this.line(`type ${name} =`);
        this.indent((printer) => {
            items.forEach((item, index) => {
                const separator = index === items.length - 1 ? ';' : ' |';

                printer.line(`${JSON.stringify(item)}${separator}`);
            });
        });

        return this;
    }

    public raw(value: string): this {
        this.lines.push(...value.split('\n'));
        return this;
    }

    public toString(): string {
        return this.lines.join('\n') + (this.lines.length > 0 ? '\n' : '');
    }

    public clear(): this {
        this.lines.length = 0;
        this.indentation = 0;

        return this;
    }
}
