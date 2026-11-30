/* Version navigateur : réglages après le chargement de la régie (voir navigateur.js). */
'use strict';
(() => {
  // pas de serveur local : pas de connexion des téléphones par le Wi-Fi
  Phones.connect = () => {};
  // partage d'écran du navigateur (choix de l'écran, de la fenêtre ou de l'onglet)
  addScreen = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: false });
      const el = document.createElement('video'); el.muted = true; el.srcObject = stream; el.play().catch(() => {});
      const s = addSource({ id: 'scr' + Date.now().toString(36), kind: 'screen', name: '🖥️ Écran', el, stream });
      stream.getVideoTracks()[0].onended = () => removeSource(s.id);
      setPreview(s.id);
    } catch (e) { if (e.name !== 'NotAllowedError') toast('Partage d\'écran impossible : ' + e.message, 'err'); }
  };
  const note = (html) => `<p class="muted small" style="border:1px solid #d9b25a55;border-radius:8px;padding:8px 10px">${html}</p>`;
  window.addEventListener('load', () => {
    const qr = document.querySelector('.qrcard'); if (qr) { qr.style.display = 'none'; qr.insertAdjacentHTML('beforebegin', note('📱 Version sans installation : les téléphones caméras du Wi-Fi demandent le logiciel installé. Ici, un téléphone peut entrer comme <b>invité à distance</b> (par internet), ou utilisez la webcam du PC (＋ Ajouter une source).')); }
    const rs = document.getElementById('remoteShow'); if (rs) { rs.style.display = 'none'; rs.insertAdjacentHTML('afterend', note('📲 La télécommande sur téléphone demande le logiciel installé.')); }
    const nw = document.getElementById('netWarn'); if (nw) nw.hidden = true;
    setTimeout(() => { const br = document.querySelector('.brand small'); if (br) br.textContent = 'Studio · régie de direct · sans installation'; document.title = 'Je suis KCCiste Studio · sans installation'; }, 1500);
  });
})();
// le bouton « Passer en direct » explique tout de suite comment diffuser sans le logiciel
document.getElementById('liveBtn').onclick = () => modal('Diffuser en direct', `<p>Un simple fichier HTML ne peut pas envoyer la vidéo vers YouTube ou Facebook : il faut un petit programme d'envoi.</p>
  <p><b>Trois possibilités :</b></p>
  <ol><li><b>Enregistrer</b> ici (bouton ⏺ Enregistrer), puis envoyer la vidéo sur YouTube après le culte.</li>
  <li>Ouvrir la régie du site <b>jesuiskcciste.com/studio</b> (connexion administrateur) : elle diffuse en direct depuis le navigateur.</li>
  <li>Installer le logiciel <b>KCC-Studio-Setup.exe</b> sur un PC personnel ou celui de l'église.</li></ol>`,
[{ label: 'Fermer', value: null, cls: 'ghost' }, { label: 'Ouvrir jesuiskcciste.com/studio', value: 'ok', cls: 'gold' }]).then((v) => { if (v) window.open('https://jesuiskcciste.com/studio', '_blank', 'noopener'); });
