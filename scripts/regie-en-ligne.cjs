/* Met la régie « sans installation » en ligne avec le site :
 *   /regie/             Je suis KCCiste Studio
 *   /regie-pika-pende/  KCC Pika Pende Studio
 * Lancé après « vite build » (dossier dist/). L'édition Pika Pende est appliquée sur une copie. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const build = (studioDir, out) => {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync(process.execPath, [path.join(studioDir, 'desktop', 'tools', 'html-web.cjs'), out], { stdio: 'inherit' });
};
// une erreur ici ne doit jamais empêcher la mise en ligne du site
try {
build(path.join(root, 'studio'), path.join(dist, 'regie', 'index.html'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'regie-'));
try {
  for (const d of ['desktop', 'camera', 'editions', 'android']) {
    const from = path.join(root, 'studio', d);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(tmp, 'studio', d), { recursive: true, filter: (f) => !f.includes(`${path.sep}node_modules`) && !f.includes(`${path.sep}dist`) });
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(tmp, 'node_modules'), 'dir');
  execFileSync(process.execPath, [path.join(tmp, 'studio', 'editions', 'appliquer.cjs'), 'pika-pende'], { stdio: 'inherit', cwd: tmp });
  build(path.join(tmp, 'studio'), path.join(dist, 'regie-pika-pende', 'index.html'));
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
} catch (e) { console.warn('Régie en ligne non fabriquée : ' + (e && e.message)); }
