const { rollup } = require('rollup');
const configurations = require('../rollup.config.cjs');

async function build() {
  for (const configuration of configurations) {
    const { output, ...inputOptions } = configuration;
    const bundle = await rollup(inputOptions);
    const outputs = Array.isArray(output) ? output : [output];

    try {
      for (const outputOptions of outputs) {
        await bundle.write(outputOptions);
      }
    } finally {
      await bundle.close();
    }
  }
}

build().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  }
);
