const fs=require('node:fs');
const {parseManifest}=require('@remnote/plugin-sdk/dist/lib');
const manifest=JSON.parse(fs.readFileSync('public/manifest.json','utf8'));
const result=parseManifest(manifest);
if(!result.success){console.error(JSON.stringify(result.errors,null,2));process.exitCode=1;}
else console.log('SDK manifest schema: valid');
