const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');

app.setName('TallerTech Manager');
app.setAppUserModelId('com.tallertech.manager');
let win, stop, closing = false;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { win?.restore(); win?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', event => {
    if (!stop || closing) return;
    event.preventDefault();
    closing = true;
    stop().finally(() => app.quit());
  });
  app.whenReady().then(launch).catch(error => {
    console.error(error);
    dialog.showErrorBox('TallerTech Manager', error.message);
    app.quit();
  });
}

async function launch() {
  const dir = app.getPath('userData');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'desktop-secrets.json');
  if (!fs.existsSync(file)) {
    if (fs.existsSync(path.join(dir, 'tallertech.db'))) throw Error('Falta desktop-secrets.json. Recuperalo de tu copia de seguridad.');
    fs.writeFileSync(file, JSON.stringify({ jwtSecret: crypto.randomBytes(48).toString('hex'),
      encryptionKey: crypto.randomBytes(32).toString('hex') }), { flag: 'wx', mode: 0o600 });
  }
  const keys = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!keys.encryptionKey || !keys.jwtSecret) throw Error('Restaurá desktop-secrets.json desde tu respaldo.');
  const token = crypto.randomUUID();
  Object.assign(process.env, { NODE_ENV:'production', DATA_DIR:dir, PORT:'0', COOKIE_SECURE:'false',
    SEED_DEMO:'false', ADMIN_USER:'admin', JWT_SECRET:keys.jwtSecret, ENCRYPTION_KEY:keys.encryptionKey,
    ADMIN_PASSWORD:crypto.randomBytes(32).toString('hex'), TT_LOCAL_TOKEN:token });
  delete process.env.LITESTREAM_REPLICA_URL;
  win = new BrowserWindow({ width:1360, height:860, minWidth:850, minHeight:600,
    backgroundColor:'#070d19', autoHideMenuBar:true, title:'TallerTech Manager',
    webPreferences:{ sandbox:true, contextIsolation:true, nodeIntegration:false, partition:'tallertech',
      preload:path.join(__dirname,'preload.cjs') } });
  win.removeMenu();
  const wc = win.webContents;
  wc.setWindowOpenHandler(() => ({action:'deny'}));
  wc.on('will-navigate', event => event.preventDefault());
  await require('./license.cjs').activate(win, ipcMain, dir);
  const db = await import('../server/db.js');
  const api = await import('../server/index.js');
  const first = !db.get('SELECT id FROM users LIMIT 1');
  if (first) {
    const setup = new Promise(resolve => {
      ipcMain.handle('initialize', (event, name, password) => {
        if (event.sender !== wc || event.senderFrame !== wc.mainFrame ||
            typeof name !== 'string' || name.trim().length < 2 || name.length > 120 ||
            typeof password !== 'string' || password.trim().length < 12 || Buffer.byteLength(password)>72 ||
            !/[a-z]/i.test(password) || !/\d/.test(password)) return false;
        process.env.ADMIN_PASSWORD = password;
        db.transaction(() => {
          db.ensureBaseData();
          db.setSettings({ workshop_name:name.trim(), workshop_address:'', workshop_phone:'', workshop_email:'',
            workshop_website:'', workshop_cuit:'', receipt_footer:'Conservá este comprobante para retirar el equipo.' });
        });
        ipcMain.removeHandler('initialize');
        resolve();
        return true;
      });
    });
    await win.loadFile(path.join(__dirname,'setup.html'));
    await setup;
  }
  const server = api.start({host:'127.0.0.1'});
  stop = api.stop;
  delete process.env.ADMIN_PASSWORD;
  await once(server,'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  wc.session.webRequest.onBeforeSendHeaders((details, callback) => {
    if (details.url.startsWith(origin + '/')) {
      details.requestHeaders['X-TallerTech-Local'] = token;
      callback({requestHeaders:details.requestHeaders});
    } else callback({cancel:/^https?:/.test(details.url)});
  });
  await win.loadURL(origin);
}
