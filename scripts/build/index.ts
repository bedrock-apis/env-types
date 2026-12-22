import consola from 'consola';
import { resolve } from 'node:path';
import { Node } from 'ts-morph';

export type EmitKind = 'lib' | 'module';
export type File = { path: string; emit: EmitKind };
export class Build {
    private files: Map<string, File> = new Map();
    private appendFiles: Map<string, File> = new Map();
    private removals: Set<string> = new Set();
    public include(file: string, emit: EmitKind = 'lib'): void {
        file = resolve(file);
        this.files.set(file, { path: file, emit });
    }

    public remove(path: string): void {
        this.removals.add(path);
    }

    public restore(path: string): void {
        this.removals.delete(path);
    }

    public append(file: string, emit: EmitKind = 'lib'): void {
        file = resolve(file);
        this.appendFiles.set(file, { path: file, emit });
    }

    public getFiles(): ReadonlyMap<string, File> {
        return this.files;
    }

    public getAppendFiles(): ReadonlyMap<string, File> {
        return this.appendFiles;
    }

    public getGraph(): PatcherGraphNode {
        const root = new PatcherGraphTree();
        for (const path of this.removals) root.add(splitPath(path), new PatchRule());
        return root;
    }
}

export abstract class PatcherGraphNode {
    public abstract apply(node: Node): void;
}

export class PatcherGraphTree extends PatcherGraphNode {
    public patches: Map<string, PatcherGraphNode> = new Map();
    public add(segments: string[], leaf: PatcherGraphNode): void {
        const [head, ...rest] = segments;
        if (head === undefined) return;

        if (rest.length === 0) {
            this.patches.set(head, leaf);
            return;
        }

        let next = this.patches.getOrInsertComputed(head, () => new PatcherGraphTree());
        if (next instanceof PatcherGraphTree) next.add(rest, leaf);
        else consola.warn('Patch paths collide: ' + segments.join('.'));
    }

    public override apply(node: Node): void {
        for (const { name, node: child } of namedChildren(node)) {
            if (child.wasForgotten()) continue;
            this.find(splitPath(name))?.apply(child);
        }
    }

    private find(segments: string[]): PatcherGraphNode | undefined {
        let current: PatcherGraphNode = this as unknown as PatcherGraphNode;
        for (const segment of segments) {
            if (!(current instanceof PatcherGraphTree)) break; // parent is removed
            const next: PatcherGraphNode | undefined = current.patches.get(segment);
            if (!next) return undefined;
            current = next;
        }
        return current;
    }
}

export class PatchRule extends PatcherGraphNode {
    public override apply(node: Node): void {
        if ('remove' in node && typeof node.remove === 'function') node.remove();
    }
}
function unquote(value: string): string {
    if (value.length >= 2) {
        const first = value[0];
        const last = value[value.length - 1];
        if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
            return value.slice(1, -1);
        }
    }
    return value;
}

function splitPath(path: string): string[] {
    return (path.match(/\[[^\]]*\]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^.]+/g) ?? []).map(unquote);
}
function* namedChildren(node: Node): Generator<{ name: string; node: Node }> {
    if (Node.isVariableDeclaration(node) || Node.isTypeAliasDeclaration(node)) {
        const type = node.getTypeNode();
        if (type && Node.isTypeLiteral(type)) yield* namedChildren(type);
        return;
    }

    let children: Node[] = [];
    if (Node.isTypeElementMembered(node) || Node.isClassDeclaration(node)) {
        children = node.getMembers();
    } else if (Node.isStatemented(node)) {
        children = node.getStatements().flatMap((st): Node[] => (Node.isVariableStatement(st) ? st.getDeclarations() : [st]));
    }

    for (const child of children) {
        if ('getName' in child && typeof child.getName === 'function') {
            const name: unknown = child.getName();
            if (typeof name === 'string') yield { name: unquote(name), node: child };
        }
    }
}
