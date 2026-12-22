# env-types

[![npm version](https://badge.fury.io/js/@bedrock-apis%2Fenv-types.svg)](https://www.npmjs.com/package/@bedrock-apis/env-types)

TypeScript type definitions for environment-specific QuickJS engine that doesn't strictly follow standard ES versioning. This package provides a curated set of global types and methods tailored for non-standard runtimes, ensuring better development experience and type safety for your projects.

> **Note:** This package is currently in **beta**. Contributions, bug reports, and suggestions are highly appreciated! Check out our [GitHub repository](https://github.com/bedrock-apis/env-types) for more information.

## Features

- Provides environment-specific TypeScript type definitions for non-standard engines.
- Covers selective feature support across different engine versions.
- Includes global classes, methods, and properties specific to each environment.
- Helps catch runtime errors early by providing accurate type safety.
- Designed to supplement and compare against TypeScript's global types.

## Installation

Install the package as a development dependency using your preferred package manager:

### npm

```bash
npm install --save-dev @bedrock-apis/env-types
```

### pnpm

```bash
pnpm add -D @bedrock-apis/env-types
```

### yarn

```bash
yarn add --dev @bedrock-apis/env-types
```

### Configuration

Add the package to the `types` field in your `tsconfig.json`:

```json
{
    "compilerOptions": {
        // ... your properties
        "noLib": true,
        "types": ["@bedrock-apis/env-types"]
    }
}
```

## Future Plan

- Continuously update with help of contributions.

## Contributing

This package is in **release candidate**, and we welcome contributions from the community. You can help by:

- Cloning and checking of all types matches latest engine environment
- Suggesting new features or improvements.

### How to repo

- Clone repo
- Install dependencies
- Run `pnpm run gen` to generate test files
- Run `pnpm run build` to build a given package released from configuration in `libs/manifest.js`

### Patching new release

When Minecraft updates their QuickJS engine, you need to find out exactly which version it is. The generator scripts should help with the changes across versions. Once you know the BDS version, add a new release under /libs/v{version}. Add new manifest changes, QuickJS declarations or fixups. In most cases, only a few changes are made to Manifest.js or QuickJS.ts. After that, check the files in the /checks/ directory for the given version, then build with your manifest in libs/manifest.ts.

If the TS globals match the script API globals, create a pull request and we will check it and release a new version.

Please visit our [GitHub repository](https://github.com/bedrock-apis/env-types) to submit issues or pull requests.
