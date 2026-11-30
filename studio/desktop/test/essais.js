const test = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const { outputUrl, hideKeys } = require('../output');
const { startServer } = require('../server');

test('adresse du direct : serveur + clé', () => {
  assert.equal(outputUrl({ url: 'rtmp://a.rtmp.youtube.com/live2/', key: 'abcd-1234-efgh' }), 'rtmp://a.rtmp.youtube.com/live2/abcd-1234-efgh');
  assert.equal(outputUrl({ url: 'rtmps://live-api-s.facebook.com:443/rtmp', key: 'FB-1?s_bl=1&a=b' }), 'rtmps://live-api-s.facebook.com:443/rtmp/FB-1?s_bl=1&a=b');
  assert.ok(outputUrl({ url: 'http://exemple', key: 'abcd' }).error);
  assert.ok(outputUrl({ url: 'rtmp://a.rtmp.youtube.com/live2', key: '' }).error);
  // copier-coller imparfaits
  assert.equal(outputUrl({ url: 'rtmp://a.rtmp.youtube.com/live2', key: ' ab cd-12\u200B34 \n' }), 'rtmp://a.rtmp.youtube.com/live2/abcd-1234');
  assert.equal(outputUrl({ url: 'rtmp://a.rtmp.youtube.com/live2', key: 'rtmp://a.rtmp.youtube.com/live2/abcd-1234' }), 'rtmp://a.rtmp.youtube.com/live2/abcd-1234');
  assert.equal(outputUrl({ url: ' rtmp://a.rtmp.youtube.com/live2 ', key: 'xxxx-yyyy-zzzz-wwww-vvvv' }), 'rtmp://a.rtmp.youtube.com/live2/xxxx-yyyy-zzzz-wwww-vvvv');
  assert.ok(outputUrl({ url: 'rtmp://a.rtmp.youtube.com/live2', key: 'rtmp://a.rtmp.youtube.com/live2' }).error);
});

test('les clés ne sont jamais affichées', () => {
  assert.equal(hideKeys('Error rtmp://a.rtmp.youtube.com/live2/abcd-1234-efgh: I/O'), 'Error rtmp://a.rtmp.youtube.com/live2/••••: I/O');
});

const open = (url) => new Promise((res, rej) => { const ws = new WebSocket(url); const q = []; ws.on('message', (d) => q.push(JSON.parse(d))); ws.once('open', () => res({ ws, q })); ws.once('error', rej); });
const until = async (fn) => { for (let i = 0; i < 100; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('délai dépassé'); };

test('mise en relation régie ↔ téléphone', async () => {
  const srv = await startServer({ port: 18787 });
  const base = `ws://127.0.0.1:${srv.port}/`;
  const cam = await open(base + '?role=camera');
  const welcome = await until(() => cam.q.find((m) => m.type === 'welcome'));
  cam.ws.send(JSON.stringify({ type: 'hello', name: 'Caméra 1', devId: 'tel-1' }));
  const regie = await open(base + '?role=regie');
  const join = await until(() => regie.q.find((m) => m.type === 'camera-join'));
  assert.equal(join.name, 'Caméra 1'); assert.equal(join.id, welcome.id);
  await until(() => cam.q.find((m) => m.type === 'regie-ready'));
  cam.ws.send(JSON.stringify({ type: 'offer', sdp: 'x' }));
  const offer = await until(() => regie.q.find((m) => m.type === 'offer'));
  assert.equal(offer.from, welcome.id);
  regie.ws.send(JSON.stringify({ to: welcome.id, type: 'answer', sdp: 'y' }));
  const ans = await until(() => cam.q.find((m) => m.type === 'answer'));
  assert.equal(ans.sdp, 'y'); assert.equal(ans.to, undefined);
  cam.ws.close();
  await until(() => regie.q.find((m) => m.type === 'camera-leave'));
  regie.ws.close(); srv.close();
});

/* ---------- ajouts : commentaires YouTube, clips, données du culte ---------- */
const extras = require('../extras');

test('lien YouTube → identifiant de la vidéo', () => {
  const id = 'aGpLLzNS9mQ';
  for (const u of [id, `https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?si=x`, `https://www.youtube.com/live/${id}?feature=share`, `https://m.youtube.com/watch?v=${id}&t=3`]) assert.equal(extras.youtubeVideoId(u), id, u);
  assert.equal(extras.youtubeVideoId('https://example.com/watch?v=' + id), null);
  assert.equal(extras.youtubeVideoId('@Jesuiskcciste'), null);
});

test('lecture du chat YouTube : JSON de la page, messages, suite', () => {
  const html = 'x window["ytInitialData"] = {"a":{"b":"}{\\"q"},"n":[1,2]};</script>';
  assert.deepEqual(extras.jsonAfter(html, 'ytInitialData'), { a: { b: '}{"q' }, n: [1, 2] });
  const msgs = extras.chatMessages([
    { addChatItemAction: { item: { liveChatTextMessageRenderer: { id: 'm1', authorName: { simpleText: 'Frère Paul' }, message: { runs: [{ text: 'Amen ' }, { emoji: { emojiId: '🙏' } }] } } } } },
    { addChatItemAction: { item: { liveChatPaidMessageRenderer: { id: 'm2', authorName: { simpleText: 'Sœur Ruth' }, purchaseAmountText: { simpleText: '5,00 $' }, message: { runs: [] } } } } },
    { addChatItemAction: { item: { liveChatViewerEngagementMessageRenderer: {} } } },
    { markChatItemAsDeletedAction: {} },
  ]);
  assert.deepEqual(msgs.map((m) => [m.id, m.author, m.text, m.amount]), [['m1', 'Frère Paul', 'Amen 🙏', ''], ['m2', 'Sœur Ruth', '', '5,00 $']]);
  assert.deepEqual(extras.nextCont([{ timedContinuationData: { continuation: 'C1', timeoutMs: 500 } }]), { token: 'C1', wait: 1500 });
  assert.equal(extras.nextCont([]), null);
});

test('données du culte : recueil, paroles et Bible présents', () => {
  const vm = require('node:vm');
  const fs = require('node:fs');
  const path = require('node:path');
  const ctx = {};
  for (const f of ['cantiques', 'paroles', 'bible']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../renderer/data', f + '.js'), 'utf8') + `;this.${f.toUpperCase()}=${f === 'cantiques' ? 'CANTIQUES' : f === 'paroles' ? 'PAROLES' : 'BIBLE'}`, ctx);
  assert.ok(ctx.CANTIQUES.length > 300);
  assert.ok(ctx.PAROLES.length >= 20);
  assert.equal(ctx.BIBLE.length, 73);
  const jean = ctx.BIBLE.find((b) => b[0] === 'Jean');
  assert.match(jean[2][2][15], /Dieu a tellement aimé le monde/);
  // le recueil de la régie suit celui du site
  const site = fs.readFileSync(path.join(__dirname, '../../../src/content/cantiques.ts'), 'utf8');
  assert.equal((site.match(/"n": \d+,/g) || []).length, ctx.CANTIQUES.length, 'relancer : node tools/donnees.cjs');
});

const FF = require('node:fs').existsSync('/usr/bin/ffmpeg') ? '/usr/bin/ffmpeg' : require('ffmpeg-static');
test('clip : morceaux WebM → MP4 de 60 s max + version verticale', { timeout: 120000 }, async () => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'essai-clip-'));
  const seg = (i, sec) => { const f = path.join(tmp, `m${i}.webm`); execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `testsrc=size=640x360:rate=30:duration=${sec}`, '-f', 'lavfi', '-i', `sine=frequency=${400 + i * 100}:duration=${sec}`, '-c:v', 'libvpx', '-b:v', '300k', '-c:a', 'libopus', f]); return fs.readFileSync(f); };
  const segments = [seg(0, 4), seg(1, 4), seg(2, 3)];
  const dir = path.join(tmp, 'Clips');
  const r = await extras.saveClip(FF, dir, segments, 8, 'flou', 'libx264', [640, 360]);
  assert.ok(r.ok, r.error);
  const dur = (f) => require('node:child_process').spawnSync(FF, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr; // infos du fichier
  assert.match(dur(r.file), /Duration: 00:00:0[78]\./);
  assert.match(dur(r.file), /640x360/);
  assert.match(dur(r.short), /1080x1920/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('télécommande : code secret obligatoire, ordres relayés à la régie, état renvoyé', async () => {
  const srv = await startServer({ port: 18890 });
  const base = `ws://127.0.0.1:${srv.port}/`;
  const regie = await open(base + '?role=regie');
  // mauvais code : refusé
  const bad = new WebSocket(base + '?role=remote&k=faux');
  const code = await new Promise((r) => bad.on('close', (c) => r(c)));
  assert.equal(code, 4003);
  const tel = await open(base + '?role=remote&k=' + srv.remoteKey);
  await until(() => regie.q.find((m) => m.type === 'remote-join'));
  tel.ws.send(JSON.stringify({ type: 'cut' }));
  const cmd = await until(() => regie.q.find((m) => m.type === 'remote-cmd' && m.cmd.type === 'cut'));
  assert.match(cmd.from, /^rc\d+$/);
  regie.ws.send(JSON.stringify({ to: 'remotes', type: 'state', pgm: 'standby' }));
  const st = await until(() => tel.q.find((m) => m.type === 'state'));
  assert.equal(st.pgm, 'standby'); assert.equal(st.to, undefined);
  tel.ws.close();
  await until(() => regie.q.find((m) => m.type === 'remote-cmd' && m.cmd.type === 'bye'));
  regie.ws.close(); srv.close();
});
