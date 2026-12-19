const { createHash, verify } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const publicKey = fs.readFileSync(path.join(__dirname, 'issuer.pem'), 'utf8');

function machineId() {
  const result = execFileSync(path.join(process.env.SystemRoot, 'System32', 'reg.exe'),
    ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid', '/reg:64'],
    { encoding: 'utf8', windowsHide: true, timeout: 8000 });
  const guid = result.match(/REG_SZ\s+([a-f0-9-]{36})\b/i)?.[1];
  if (!guid) throw Error('No se pudo identificar la instalación de Windows.');
  const hash = createHash('sha256').update('TallerTech.Desktop.v1/' + guid.toLowerCase()).digest('hex');
  return 'TT-' + hash.slice(0,24).toUpperCase().match(/.{4}/g).join('-');
}

function valid(code, id) {
  if (typeof code !== 'string' || !/^TTD1\.[\w-]{86}$/.test(code)) return false;
  const signature = Buffer.from(code.slice(5), 'base64url');
  return signature.toString('base64url') === code.slice(5) &&
    verify('sha256', Buffer.from('TallerTech.Desktop.v1/permanent/' + id),
      { key: publicKey, dsaEncoding:'ieee-p1363' }, signature);
}

async function activate(win, ipcMain, dir) {
  const file = path.join(dir, 'desktop.license');
  const id = machineId();
  if (fs.existsSync(file) && valid(fs.readFileSync(file,'utf8').trim(), id)) return;
  const wc = win.webContents;
  const done = new Promise(resolve => {
    ipcMain.handle('activate', (event, value) => {
      if (event.sender !== wc || event.senderFrame !== wc.mainFrame ||
          typeof value !== 'string' || !valid(value.trim(), id)) return false;
      fs.writeFileSync(file + '.tmp', value.trim(), {mode:0o600});
      fs.renameSync(file + '.tmp', file);
      ipcMain.removeHandler('activate');
      resolve();
      return true;
    });
  });
  await win.loadFile(path.join(__dirname,'activate.html'), {query:{id}});
  await done;
}
module.exports = {activate, valid, machineId};
