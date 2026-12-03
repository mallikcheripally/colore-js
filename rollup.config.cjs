const typescriptModule = require('@rollup/plugin-typescript');
const terserModule = require('@rollup/plugin-terser');
const nodeResolveModule = require('@rollup/plugin-node-resolve');
const commonjsModule = require('@rollup/plugin-commonjs');
const aliasModule = require('@rollup/plugin-alias');
const path = require('path');
const { finalizeDeclarations } = require('./scripts/finalize-declarations.cjs');

function pickPlugin(mod, namedExport) {
    if (namedExport && typeof mod?.[namedExport] === 'function') {
        return mod[namedExport];
    }
    if (typeof mod?.default === 'function') {
        return mod.default;
    }
    return mod;
}

const typescript = pickPlugin(typescriptModule);
const terser = pickPlugin(terserModule);
const resolve = pickPlugin(nodeResolveModule, 'nodeResolve');
const commonjs = pickPlugin(commonjsModule);
const alias = pickPlugin(aliasModule);

const input = {
    index: 'src/index.ts',
    fn: 'src/fn/index.ts',
};

function entryFileNameFor(format, entryName) {
    const ext = format === 'es' ? 'esm.js' : 'cjs';

    switch (entryName) {
        case 'index':
            return `colore.${ext}`;
        case 'fn':
            return `fn/colore-fn.${ext}`;
        default:
            return `${entryName}.${ext}`;
    }
}

function createPlugins({ module, emitDeclarations }) {
    return [
        alias({
            entries: [
                { find: '@', replacement: path.resolve(__dirname, 'src') },
            ],
        }),
        resolve(),
        commonjs(),
        typescript({
            tsconfig: './tsconfig.json',
            compilerOptions: {
                declaration: emitDeclarations,
                declarationMap: false,
            },
        }),
        terser({
            maxWorkers: 1,
            ecma: 2019,
            module,
            toplevel: true,
            compress: {
                drop_console: true,
                drop_debugger: true,
                passes: 2,
                dead_code: true,
            },
            // Keep the public class names readable in logs and stack traces.
            keep_classnames: /^(Color|ColorError)$/,
            mangle: {
                properties: {
                    regex: /^_/,
                },
            },
            output: {
                comments: false,
            },
        }),
    ];
}

function createOutput(format) {
    return {
        dir: 'dist',
        format,
        ...(format === 'cjs' ? { exports: 'named' } : {}),
        sourcemap: true,
        entryFileNames: (chunkInfo) => entryFileNameFor(format, chunkInfo.name),
        chunkFileNames: `chunks/[name]-[hash].${format === 'es' ? 'esm.js' : 'cjs'}`,
    };
}

function finalizeDeclarationsPlugin() {
    return {
        name: 'finalize-declarations',
        writeBundle() {
            finalizeDeclarations();
        },
    };
}

module.exports = [
    {
        input,
        output: createOutput('es'),
        plugins: createPlugins({ module: true, emitDeclarations: true }),
    },
    {
        input,
        output: createOutput('cjs'),
        plugins: [
            ...createPlugins({ module: false, emitDeclarations: false }),
            finalizeDeclarationsPlugin(),
        ],
    },
];
