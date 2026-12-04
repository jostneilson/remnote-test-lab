const esbuild = require('esbuild');
const fs = require('node:fs');
require.extensions['.ts'] = (m, filename) => m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'ts',format:'cjs',target:'node18'}).code,filename);
require('../tests/activation.test.cjs');
require('../tests/native.test.cjs');

require('../tests/widgets.test.cjs');

require("../tests/confidence-interaction.test.cjs");

require("../tests/attempts.test.cjs");
