import path from 'node:path';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const root = process.cwd();
const temp = path.resolve('.build-tmp/temp');
fs.mkdirSync(temp,{recursive:true});
Object.assign(process.env,{TEMP:temp,TMP:temp,VITE_DESKTOP:'true'});
function run(cmd,args){
  const result=spawnSync(cmd,args,{stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) process.exit(1);
}
const {build}=await import('vite');
await build();
if(process.argv[2]==='dev') run(require('electron'),[root]);
else {
  run(process.execPath,['node_modules/@electron-forge/cli/dist/electron-forge.js','package','--platform','win32','--arch','x64']);
  const nsis=process.env.MAKENSIS || path.join(process.env.LOCALAPPDATA,'electron-builder/Cache/nsis/nsis-3.0.4.1/makensis.exe');
  run(nsis,['desktop/setup.nsi']);
}
