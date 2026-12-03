const esbuild = require('esbuild');
const fs = require('node:fs');
require.extensions['.ts'] = (m, filename) => m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'ts',format:'cjs',target:'node18'}).code,filename);
require('../tests/core.test.cjs');
