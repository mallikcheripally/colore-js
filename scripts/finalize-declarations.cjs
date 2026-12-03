const fs = require('node:fs');
const path = require('node:path');

const distDir = path.resolve(__dirname, '..', 'dist');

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

function hasRuntimeExtension(specifier) {
  return /\.(?:[cm]?js|json|node)$/i.test(specifier);
}

function rewriteRelativeSpecifiers(source, runtimeExtension) {
  return source.replace(/(['"])(\.\.?\/[^'"\r\n]+)\1/g, (match, quote, specifier) => {
    if (hasRuntimeExtension(specifier)) return match;
    return `${quote}${specifier}${runtimeExtension}${quote}`;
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
    const emittedSource = fs.readFileSync(esmPath, 'utf8');
    const cjsPath = `${esmPath.slice(0, -'.d.ts'.length)}.d.cts`;

    fs.writeFileSync(esmPath, rewriteRelativeSpecifiers(emittedSource, '.js'));
    fs.writeFileSync(cjsPath, rewriteRelativeSpecifiers(emittedSource, '.cjs'));
  }

  console.log(`Finalized ${files.length} ESM declarations and ${files.length} CommonJS declarations.`);
}

module.exports = { finalizeDeclarations };

if (require.main === module) {
  finalizeDeclarations();
}
