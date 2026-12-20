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

function validTrial(code, id, now = Date.now()) {
  if (typeof code !== 'string' || !/^TTT1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(code)) return false;
  const [, encoded, rawSignature] = code.split('.');
  let payload;
  try { payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')); } catch { return false; }
  if (payload?.id !== id || !Number.isInteger(payload?.expiresAt) || payload.expiresAt <= now) return false;
  const signature = Buffer.from(rawSignature, 'base64url');
  const data = Buffer.from(`TallerTech.Desktop.v1/trial/${id}/${payload.expiresAt}`);
  return signature.toString('base64url') === rawSignature &&
    verify('sha256', data, { key: publicKey, dsaEncoding:'ieee-p1363' }, signature);
}

function saveJson(file, value) {
  fs.writeFileSync(file + '.tmp', JSON.stringify(value), {mode:0o600});
  fs.renameSync(file + '.tmp', file);
}

async function activate(win, ipcMain, dir) {
  const file = path.join(dir, 'desktop.license');
  const trialFile = path.join(dir, 'desktop-trial.json');
  const id = machineId();
  const now = Date.now();
  if (fs.existsSync(file)) {
    const code = fs.readFileSync(file,'utf8').trim();
    if (valid(code, id) || validTrial(code, id, now)) return;
  }
  let trial = null;
  try { trial = JSON.parse(fs.readFileSync(trialFile, 'utf8')); } catch {}
  if (!trial) {
    trial = { startedAt: now, lastSeenAt: now };
    saveJson(trialFile, trial);
  }
  const trialEndsAt = Number(trial.startedAt) + 7 * 24 * 60 * 60 * 1000;
  if (now >= trialEndsAt || now < Number(trial.lastSeenAt || 0)) {
    trial = null;
  } else {
    saveJson(trialFile, {startedAt:Number(trial.startedAt), lastSeenAt:now});
    return { trial: true, trialEndsAt };
  }
  const wc = win.webContents;
  const done = new Promise(resolve => {
    ipcMain.handle('activate', (event, value) => {
      if (event.sender !== wc || event.senderFrame !== wc.mainFrame ||
          typeof value !== 'string' || (!valid(value.trim(), id) && !validTrial(value.trim(), id))) return false;
      fs.writeFileSync(file + '.tmp', value.trim(), {mode:0o600});
      fs.renameSync(file + '.tmp', file);
      ipcMain.removeHandler('activate');
      resolve({ trial: false });
      return true;
    });
  });
  await win.loadFile(path.join(__dirname,'activate.html'), {query:{id, trial:'expired'}});
  return await done;
}
module.exports = {activate, valid, validTrial, machineId};
