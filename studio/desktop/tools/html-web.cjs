/* Fabrique la régie en un seul fichier HTML (sans installation) à partir de renderer/.
 * Usage : node studio/desktop/tools/html-web.cjs <sortie.html> [--sans-bible]
 * La Bible (5 Mo) est incluse par défaut : la recherche de versets marche hors ligne. */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'renderer'), D = path.join(__dirname, '..');
const out = process.argv[2] || 'Regie-KCC-Studio.html', sansBible = process.argv.includes('--sans-bible');
let html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const js = (p) => fs.readFileSync(p, 'utf8').replace(/<\/script/gi, '<\\/script');
const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const dataUri = (p) => `data:${mime[path.extname(p)] || 'application/octet-stream'};base64,${fs.readFileSync(p).toString('base64')}`;
// images de renderer/img (dans le HTML, le CSS et le JS)
const imgs = fs.readdirSync(path.join(R, 'img'));
const inlineImgs = (t) => { for (const f of imgs) t = t.split(`img/${f}`).join(dataUri(path.join(R, 'img', f))); return t; };
// pas de politique de sécurité réservée à l'application (le fichier est ouvert depuis le disque)
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\s*/i, '');
html = html.replace('<link rel="stylesheet" href="regie.css">', () => `<style>\n${inlineImgs(fs.readFileSync(path.join(R, 'regie.css'), 'utf8'))}\n</style>`);
let first = true;
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
  if (/^https?:/.test(src)) return m;
  if (sansBible && /bible\.js$/.test(src)) return '<script>window.BIBLE = window.BIBLE || null;</script>';
  let file = path.resolve(R, src);
  // sur le serveur du site, les modules sont installés à la racine du dépôt
  if (!fs.existsSync(file) && src.includes('node_modules/')) file = path.resolve(D, '..', '..', 'node_modules', src.split('node_modules/')[1]);
  // la bibliothèque Supabase (webpack) a besoin d'une adresse de script : on la sert en data:
  if (/supabase\.js$/.test(src)) return `<script src="data:text/javascript;base64,${fs.readFileSync(file).toString('base64')}"></script>`;
  let s = `<script>\n${inlineImgs(js(file))}\n</script>`;
  if (first) { s = `<script>\n${js(path.join(D, 'web', 'navigateur.js'))}\n</script>\n` + s; first = false; }
  if (/regie\.js$/.test(src)) s += `\n<script>\n${js(path.join(D, 'web', 'apres.js'))}\n</script>`;
  return s;
});
html = inlineImgs(html);
fs.writeFileSync(out, html);
console.log(`${out} : ${(fs.statSync(out).size / 1e6).toFixed(1)} Mo`);
