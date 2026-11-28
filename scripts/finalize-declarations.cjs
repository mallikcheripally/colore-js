const fs = require('node:fs');
const path = require('node:path');

const distDir = path.resolve(__dirname, '..', 'dist');

const SPECIFIER = /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])((?:@\/|\.\.?\/)[^'"\r\n]+)\2/g;

function declarationFiles(directory) {
    const files = [];

    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...declarationFiles(absolutePath));
        } else if (entry.isFile() && entry.name.endsWith('.d.ts')) {
            files.push(absolutePath);
        }
    }

    return files;
}

function toRelativeSpecifier(filePath, specifier) {
    const withoutExtension = specifier.replace(/\.(?:c|m)?js$/, '');
    const target = withoutExtension.startsWith('@/')
        ? path.join(distDir, withoutExtension.slice(2))
        : path.resolve(path.dirname(filePath), withoutExtension);

    let resolved = target;
    if (!fs.existsSync(`${target}.d.ts`)) {
        if (fs.existsSync(path.join(target, 'index.d.ts'))) {
            resolved = path.join(target, 'index');
        } else {
            throw new Error(`Cannot resolve "${specifier}" in ${path.relative(distDir, filePath)}`);
        }
    }

    let relative = path.relative(path.dirname(filePath), resolved).split(path.sep).join('/');
    if (!relative.startsWith('.')) relative = `./${relative}`;
    return relative;
}

function rewriteSpecifiers(filePath, source, runtimeExtension) {
    return source.replace(SPECIFIER, (match, prefix, quote, specifier) => {
        return `${prefix}${quote}${toRelativeSpecifier(filePath, specifier)}${runtimeExtension}${quote}`;
    });
}

function finalizeDeclarations() {
    if (!fs.existsSync(distDir)) {
        throw new Error(`Declaration output directory does not exist: ${distDir}`);
    }

    const files = declarationFiles(distDir);
    if (files.length === 0) {
        throw new Error('No .d.ts files were emitted; cannot finalize declarations.');
    }

    for (const esmPath of files) {
        const source = fs.readFileSync(esmPath, 'utf8');
        const cjsPath = `${esmPath.slice(0, -'.d.ts'.length)}.d.cts`;

        fs.writeFileSync(cjsPath, rewriteSpecifiers(esmPath, source, '.cjs'));
        fs.writeFileSync(esmPath, rewriteSpecifiers(esmPath, source, '.js'));
    }
}

module.exports = { finalizeDeclarations };

if (require.main === module) {
    finalizeDeclarations();
}
