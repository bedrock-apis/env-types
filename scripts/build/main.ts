import { Node, Project, SourceFile } from 'ts-morph';
import { Build } from './index';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Builder } from './builder';

const INTRO = `
/*! *****************************************************************************
This file includes content derived from Microsoft's TypeScript standard library
declaration files (lib.es*.d.ts), licensed under the Apache License, Version 2.0.

Modifications include: Portions of the original files have been removed to 
include only the declarations used by this project.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0

THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
MERCHANTABILITY OR NON-INFRINGEMENT.

See the Apache Version 2.0 License for specific language governing permissions
and limitations under the License.
***************************************************************************** */

/// <reference no-default-lib="true"/>

export {};
`;

const b = new Build();

const { build, finalize, append } = await import(pathToFileURL(resolve('libs/manifest.js')).href);
build(b);
append(b);

const project = new Project({
    useInMemoryFileSystem: true,
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
    skipLoadingLibFiles: true,
    compilerOptions: {
        noLib: true,
    },
});

const graph = b.getGraph();

function removeDeclareKeywords(sourceFile: SourceFile): void {
    sourceFile.forEachDescendant((node) => {
        if (Node.isAmbientable(node) && node.hasDeclareKeyword()) node.setHasDeclareKeyword(false);
    });
}

const builder = new Builder();
builder.appendHeader(INTRO);

await Promise.all(
    Array.from(b.getFiles().values()).map((file) =>
        readFile(file.path).then((_) => {
            const text = _.toString().replace(/^\/\/\/[ \t]*<reference[ \t]+(?:lib|path|types)[ \t]*=.*(?:\r?\n|$)/gm, '');
            const src = project.createSourceFile(file.path, text);
            graph.apply(src);
            if (file.emit === 'lib') removeDeclareKeywords(src);

            builder.appendFile(file, src.getFullText());
        }),
    ),
);
await Promise.all(
    Array.from(b.getAppendFiles().values()).map((file) =>
        readFile(file.path).then((_) => {
            const src = project.createSourceFile(file.path, _.toString());
            if (file.emit === 'lib') removeDeclareKeywords(src);
            builder.appendFile(file, src.getFullText());
        }),
    ),
);

await writeFile('lib.d.ts', finalize(builder.emit()));
