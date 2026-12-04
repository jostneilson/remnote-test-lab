const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('public/manifest.json', 'utf8'));
const version = [manifest.version.major, manifest.version.minor, manifest.version.patch].join('.');
if (version !== pkg.version || lock.version !== version || lock.packages[''].version !== version) throw Error('Source versions disagree');
if (manifest.requestNative || manifest.requiredScopes.some(s => s.level.includes('Delete'))) throw Error('Unexpected expanded permissions');
if (!manifest.repoUrl || !manifest.supportUrl || !manifest.changelogUrl || manifest.unlisted !== false) throw Error('Public submission metadata is incomplete');
for (const file of ['README.md', 'LICENSE', 'CONTRIBUTING.md', 'docs/PRIVACY.md', 'docs/RELEASING.md', 'docs/ACCEPTANCE.md', 'docs/AGENT-GUIDE.md']) if (!fs.existsSync(file)) throw Error('Missing release document: ' + file);
const archive = `release/Test-Lab-${version}.zip`;
const result = spawnSync('python3', ['-c', `import zipfile,json,sys
from pathlib import Path
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 expected={'README.md','manifest.json','logo.svg','index.html'} | {name+suffix+'.js' for name in ['index','native_document','native_confidence','native_sidebar'] for suffix in ['', '-sandbox']}
 assert set(z.namelist())==expected, 'Unexpected/missing files in plugin ZIP'
 assert json.loads(z.read('manifest.json'))==json.loads(Path('public/manifest.json').read_text())
 for name in expected:
  if name.endswith('.js') or name=='README.md':
   text=z.read(name).decode()
   assert '/Users/' not in text, 'Private operational data in package'
print('ZIP CRC, allowlist, source/manifest/version and private-data checks pass.')`, archive], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
