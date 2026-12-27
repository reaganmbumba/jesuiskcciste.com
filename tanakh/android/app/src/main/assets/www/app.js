/* Tanakh — application de lecture (Torah, Prophètes, Écrits) (Bible du Rabbinat, trad. Zadoc Kahn, 1899).
   Tout fonctionne sans Internet : le texte est dans bible.js, les préférences dans le téléphone. */
(function () {
  "use strict";
  var B = window.BIBLE;
  var byId = {};
  B.books.forEach(function (b, i) { b.index = i; byId[b.id] = b; });
  var $ = function (s) { return document.querySelector(s); };
  var view = $("#view");
  var bridge = window.KCCBible || null;

  /* ---------- Préférences et données de l'utilisateur ---------- */
  var KEY = "tanakh.v1";
  var S = { last: null, read: {}, fav: {}, hl: {}, notes: {}, theme: "clair", font: "serif", size: 19, layout: "texte", searches: [] };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function applyPrefs() {
    var r = document.documentElement;
    r.setAttribute("data-theme", S.theme);
    r.setAttribute("data-font", S.font);
    r.style.setProperty("--reader", S.size + "px");
    var meta = document.querySelector('meta[name="theme-color"]');
    var bg = getComputedStyle(r).getPropertyValue("--bg").trim();
    if (meta) meta.setAttribute("content", bg);
    if (bridge && bridge.setTheme) try { bridge.setTheme(bg, S.theme === "sombre"); } catch (e) {}
  }
  applyPrefs();

  /* ---------- Outils ---------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, "'"); }
  function avail(b) { return b.chapters.length; }
  function hasChap(b, c) { return b.chapters[c - 1] && b.chapters[c - 1].length; }
  function ref(b, c, v) { return b.name + " " + c + (v ? ":" + v : ""); }
  function verse(b, c, v) { var ch = b.chapters[c - 1]; return ch ? ch[v - 1] : ""; }
  function plural(n, w) { return n + " " + w + (n > 1 ? "s" : ""); }
  function abbr(name) { var m = name.match(/^(\d)\s+(.+)$/); return m ? m[1] + m[2].slice(0, 2) : name.slice(0, 3); }
  function toast(msg) { var t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 1800); }
  function share(text) {
    if (bridge && bridge.share) return bridge.share(text);
    if (navigator.share) return navigator.share({ text: text }).catch(function () {});
    copy(text);
  }
  function copy(text) {
    if (bridge && bridge.copy) { bridge.copy(text); return toast("Verset copié"); }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("Verset copié"); });
  }
  var ICON = {
    right: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M6 4h9l3 3v13H6z"/><path d="M9 10h6M9 14h6"/></svg>'
  };

  /* ---------- En-tête ---------- */
  function setTop(eyebrow, title, backTo) {
    $("#top-eyebrow").textContent = eyebrow;
    $("#top-title").textContent = title;
    var back = $("#back");
    back.hidden = !backTo;
    back.onclick = function () { location.hash = backTo; };
  }
  $("#top-action").onclick = openSettings;

  /* ---------- Verset du jour ---------- */
  var DAILY = ["gen.1.1", "jos.1.9", "esa.41.10", "deu.31.8", "esa.40.31", "nom.6.24", "esa.43.2", "deu.6.5", "1sa.16.7", "esa.26.3",
    "esa.55.8", "esa.40.8", "exo.14.14", "deu.30.19", "esa.30.15", "1sa.2.2", "esa.54.10", "gen.28.15", "exo.15.2", "esa.12.2",
    "deu.8.3", "esa.1.18", "lev.19.18", "esa.40.29", "jos.24.15", "2sa.22.2", "1ro.8.23", "esa.9.5", "deu.4.29", "gen.12.2", "esa.58.11"];
  function parseKey(k) { var p = k.split("."); return { b: byId[p[0]], c: +p[1], v: +p[2] }; }
  function dailyVerse() {
    var d = new Date(), start = new Date(d.getFullYear(), 0, 0);
    var day = Math.floor((d - start) / 864e5);
    for (var i = 0; i < DAILY.length; i++) {
      var r = parseKey(DAILY[(day + i) % DAILY.length]);
      if (r.b && verse(r.b, r.c, r.v)) return r;
    }
    return { b: B.books[0], c: 1, v: 1 };
  }

  /* ---------- Pages ---------- */
  function home() {
    setTop("Bible du Rabbinat", "Le Tanakh");
    var d = dailyVerse(), txt = verse(d.b, d.c, d.v);
    var h = '<section class="hero"><div class="eyebrow">Verset du jour</div><blockquote>« ' + esc(txt) + ' »</blockquote>' +
      '<cite>' + esc(ref(d.b, d.c, d.v)) + '</cite><div class="hero-actions">' +
      '<a class="pill gold" href="#/lire/' + d.b.id + '/' + d.c + '/' + d.v + '">' + ICON.play + 'Lire le chapitre</a>' +
      '<button class="pill" id="share-daily">' + ICON.share + 'Partager</button></div></section>';

    var last = S.last && byId[S.last.b] && hasChap(byId[S.last.b], S.last.c) ? S.last : null;
    var lb = last ? byId[last.b] : B.books[0], lc = last ? last.c : 1;
    var readInBook = lb.chapters.filter(function (_, i) { return S.read[lb.id + "." + (i + 1)]; }).length;
    h += '<div class="section-title"><h2>' + (last ? "Reprendre la lecture" : "Commencer la lecture") + '</h2></div>' +
      '<a class="card continue" href="#/lire/' + lb.id + '/' + lc + '"><div class="badge">' + esc(abbr(lb.name)) + '</div>' +
      '<div class="meta"><b>' + esc(lb.name) + ' · chapitre ' + lc + '</b><span>' + readInBook + ' sur ' + lb.total + ' chapitres lus</span>' +
      '<div class="progress"><i style="width:' + Math.round(readInBook / lb.total * 100) + '%"></i></div></div>' + ICON.right + '</a>';

    h += '<a class="card continue" href="#/precher"><div class="badge">' + ICON.note + '</div><div class="meta"><b>Aide au prédicateur</b><span>Un texte à prêcher et l\'interprétation du Prophète</span></div>' + ICON.right + '</a>';
    h += '<div class="section-title"><h2>La Torah</h2><a href="#/livres/torah">Tout voir</a></div><div class="chips">';
    B.books.filter(function (b) { return b.section === "torah"; }).forEach(function (b) {
      h += '<a class="book-chip" href="#/livre/' + b.id + '"><div class="abbr">' + esc(abbr(b.name)) + '</div><div><b>' + esc(b.name) + '</b><br><span>' + plural(b.total, "chapitre") + '</span></div></a>';
    });
    h += '</div>';

    var nRead = Object.keys(S.read).length, nFav = Object.keys(S.fav).length, nHl = Object.keys(S.hl).length;
    h += '<div class="section-title"><h2>Mon parcours</h2></div><div class="stats">' +
      '<div class="card stat"><b>' + nRead + '</b><span>chapitres lus</span></div>' +
      '<a class="card stat" href="#/favoris"><b>' + nFav + '</b><span>favoris</span></a>' +
      '<a class="card stat" href="#/favoris"><b>' + nHl + '</b><span>surlignés</span></a></div>';
    view.innerHTML = h;
    $("#share-daily").onclick = function () { share("« " + txt + " »\n— " + ref(d.b, d.c, d.v) + " (Bible du Rabbinat)"); };
  }

  var curSection = "torah";
  function books(section) {
    if (section) curSection = section;
    setTop("Bible du Rabbinat", "Les livres");
    var h = '<div class="seg">';
    B.sections.forEach(function (s) { h += '<button data-s="' + s.id + '" class="' + (s.id === curSection ? "on" : "") + '">' + esc(s.name.replace(/^(La|Les) /, "")) + '</button>'; });
    h += '</div><div class="book-list">';
    var n = 0;
    B.books.forEach(function (b) {
      n++;
      if (b.section !== curSection) return;
      var a = avail(b), done = b.chapters.filter(function (_, i) { return S.read[b.id + "." + (i + 1)]; }).length;
      var sub = a ? plural(b.total, "chapitre") + (done ? " · " + done + " lu" + (done > 1 ? "s" : "") : "") : "Bientôt disponible";
      if (a && a < b.total) sub = a + " sur " + b.total + " chapitres disponibles";
      h += '<a class="book-row' + (a ? "" : " soon") + '" href="' + (a ? "#/livre/" + b.id : "javascript:void 0") + '"><div class="num">' + n + '</div>' +
        '<div class="t"><b>' + esc(b.name) + '</b><span>' + sub + '</span></div>' + (a ? ICON.right : '<span class="soon-tag">bientôt</span>') + '</a>';
    });
    h += '</div>';
    if (B.books.some(function (b) { return b.section === curSection && avail(b) < b.total; }))
      h += '<p class="hint">Les livres marqués « bientôt » seront ajoutés dans une prochaine version de l\'application.</p>';
    view.innerHTML = h;
    view.querySelectorAll(".seg button").forEach(function (btn) { btn.onclick = function () { location.replace("#/livres/" + btn.dataset.s); }; });
    view.querySelectorAll(".book-row.soon").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); toast("Ce livre arrive bientôt"); }; });
  }

  function book(id) {
    var b = byId[id]; if (!b) return books();
    curSection = b.section;
    setTop(B.sections.filter(function (s) { return s.id === b.section; })[0].name, b.name, "#/livres/" + b.section);
    var h = histCard(b.id) + '<p class="hint">Choisissez un chapitre.</p><div class="chap-grid">';
    for (var c = 1; c <= b.total; c++) {
      var ok = hasChap(b, c);
      h += '<button data-c="' + c + '" class="' + (S.read[b.id + "." + c] ? "read" : "") + '"' + (ok ? "" : " disabled") + '>' + c + '</button>';
    }
    h += '</div>';
    if (avail(b) < b.total) h += '<p class="hint">Les chapitres grisés ne sont pas encore dans l\'application.</p>';
    view.innerHTML = h;
    view.querySelectorAll(".chap-grid button").forEach(function (btn) { btn.onclick = function () { location.hash = "#/lire/" + b.id + "/" + btn.dataset.c; }; });
  }

  function neighbour(b, c, dir) {
    var bi = b.index, cc = c + dir;
    while (bi >= 0 && bi < B.books.length) {
      var bb = B.books[bi];
      if (cc < 1) { bi--; if (bi < 0) break; cc = B.books[bi].total; continue; }
      if (cc > bb.total) { bi++; cc = 1; continue; }
      if (hasChap(bb, cc)) return { b: bb, c: cc };
      cc += dir;
    }
    return null;
  }

  function reader(id, c, v) {
    var b = byId[id];
    if (!b) { var l = S.last; if (l && byId[l.b]) { b = byId[l.b]; c = l.c; } else { b = B.books[0]; c = 1; } }
    c = Math.max(1, Math.min(+c || 1, b.total));
    setTop(b.name, b.name + " " + c, "#/livre/" + b.id);
    var ch = b.chapters[c - 1] || [];
    var h = '<article class="reader" data-layout="' + S.layout + '"><h2>' + c + '</h2><div class="chap-sub">' + esc(b.name) + '</div>';
    if (!ch.length) h += '<div class="missing">Ce chapitre n\'est pas encore dans l\'application.</div>';
    else {
      h += '<div class="text">';
      ch.forEach(function (t, i) {
        if (!t) return;
        var k = b.id + "." + c + "." + (i + 1), cls = "v";
        if (S.hl[k]) cls += " hl-" + S.hl[k];
        if (S.fav[k]) cls += " fav";
        h += '<span class="' + cls + '" id="v' + (i + 1) + '" data-v="' + (i + 1) + '"><sup>' + (i + 1) + '</sup>' + esc(t) + '</span> ';
      });
      h += '</div>';
    }
    var prev = neighbour(b, c, -1), next = neighbour(b, c, 1);
    h += '<div class="nav-chap"><button id="prev"' + (prev ? "" : " disabled") + '>' + ICON.left + (prev ? esc(prev.b === b ? "Chapitre " + prev.c : prev.b.name + " " + prev.c) : "Début") + '</button>' +
      '<button id="next"' + (next ? "" : " disabled") + '>' + (next ? esc(next.b === b ? "Chapitre " + next.c : next.b.name + " " + next.c) : "Fin") + ICON.next + '</button></div></article>';
    view.innerHTML = h;
    if (ch.length) { S.last = { b: b.id, c: c }; S.read[b.id + "." + c] = 1; save(); }
    var go = function (n) { if (n) location.hash = "#/lire/" + n.b.id + "/" + n.c; };
    $("#prev").onclick = function () { go(prev); };
    $("#next").onclick = function () { go(next); };
    view.querySelectorAll(".v").forEach(function (el) { el.onclick = function () { verseSheet(b, c, +el.dataset.v, el); }; });
    if (v) {
      var el = document.getElementById("v" + v);
      if (el) setTimeout(function () { el.scrollIntoView({ block: "center" }); el.classList.add("flash"); setTimeout(function () { el.classList.remove("flash"); }, 1600); }, 30);
    } else window.scrollTo(0, 0);
    // glisser à gauche / à droite pour changer de chapitre
    var x0 = null, y0 = 0;
    view.ontouchstart = function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    view.ontouchend = function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 2) go(dx < 0 ? next : prev);
    };
  }

  var idx = null;
  function buildIndex() {
    if (idx) return idx;
    idx = [];
    B.books.forEach(function (b) { b.chapters.forEach(function (ch, ci) { ch.forEach(function (t, vi) { idx.push([b, ci + 1, vi + 1, norm(t)]); }); }); });
    return idx;
  }
  function highlight(text, q) {
    var n = norm(text), out = "", i = 0, j;
    if (!q) return esc(text);
    while ((j = n.indexOf(q, i)) !== -1) { out += esc(text.slice(i, j)) + "<mark>" + esc(text.slice(j, j + q.length)) + "</mark>"; i = j + q.length; }
    return out + esc(text.slice(i));
  }
  function search(initial) {
    setTop("Bible du Rabbinat", "Rechercher");
    view.innerHTML = '<label class="search-box">' + ICON.search + '<input id="q" type="search" placeholder="Un mot, une phrase, ex. lumière" autocomplete="off" enterkeyhint="search"></label><div id="res"></div>';
    var input = $("#q"), res = $("#res"), timer;
    function run() {
      var raw = input.value.trim(), q = norm(raw);
      if (q.length < 2) {
        var r = '<div class="empty">' + ICON.search + '<div>Cherchez un mot dans tout le Tanakh.<br>Les accents ne comptent pas.</div></div>';
        if (S.searches.length) { r = '<div class="section-title"><h2>Recherches récentes</h2></div><div class="choice">' + S.searches.map(function (s) { return '<button data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join("") + '</div>'; }
        res.innerHTML = r;
        res.querySelectorAll("[data-q]").forEach(function (bt) { bt.onclick = function () { input.value = bt.dataset.q; run(); }; });
        return;
      }
      var hits = buildIndex().filter(function (e) { return e[3].indexOf(q) !== -1; });
      var h = '<p class="hint">' + (hits.length ? plural(hits.length, "verset") + " trouvé" + (hits.length > 1 ? "s" : "") + (hits.length > 300 ? " · 300 premiers affichés" : "") : "Aucun verset trouvé.") + '</p>';
      hits.slice(0, 300).forEach(function (e) {
        h += '<a class="result" href="#/lire/' + e[0].id + '/' + e[1] + '/' + e[2] + '"><div class="ref">' + esc(ref(e[0], e[1], e[2])) + '</div><p>' + highlight(verse(e[0], e[1], e[2]), q) + '</p></a>';
      });
      res.innerHTML = h;
      res.querySelectorAll(".result").forEach(function (a) { a.addEventListener("click", function () {
        S.searches = [raw].concat(S.searches.filter(function (s) { return s !== raw; })).slice(0, 8); save();
      }); });
    }
    input.oninput = function () { clearTimeout(timer); timer = setTimeout(run, 180); };
    if (initial) input.value = initial;
    run();
    if (!initial) setTimeout(function () { input.focus(); }, 50);
  }

  var favTab = "fav";
  function favorites() {
    setTop("Mes versets", "Favoris et notes");
    var h = '<div class="seg"><button data-t="fav" class="' + (favTab === "fav" ? "on" : "") + '">Favoris</button><button data-t="hl" class="' + (favTab === "hl" ? "on" : "") + '">Surlignés</button><button data-t="notes" class="' + (favTab === "notes" ? "on" : "") + '">Notes</button></div>';
    var src = favTab === "fav" ? S.fav : favTab === "hl" ? S.hl : S.notes;
    var keys = Object.keys(src).filter(function (k) { var r = parseKey(k); return r.b && verse(r.b, r.c, r.v); });
    if (favTab === "fav") keys.sort(function (a, b) { return S.fav[b] - S.fav[a]; });
    else keys.sort(function (a, b) { var x = parseKey(a), y = parseKey(b); return x.b.index - y.b.index || x.c - y.c || x.v - y.v; });
    if (!keys.length) {
      h += '<div class="empty">' + ICON.bookmark + '<div>' + { fav: "Aucun favori pour l'instant.", hl: "Aucun verset surligné.", notes: "Aucune note." }[favTab] +
        '<br>Touchez un verset pendant la lecture pour le garder.</div></div>';
    }
    keys.forEach(function (k) {
      var r = parseKey(k), col = S.hl[k];
      h += '<a class="fav-item" href="#/lire/' + r.b.id + '/' + r.c + '/' + r.v + '"' + (col ? ' style="border-left-color:var(--hl-' + col + ')"' : "") + '><div class="ref">' + esc(ref(r.b, r.c, r.v)) + '</div><p>' + esc(verse(r.b, r.c, r.v)) + '</p>' +
        (S.notes[k] ? '<div class="note">' + esc(S.notes[k]) + '</div>' : "") + '</a>';
    });
    view.innerHTML = h;
    view.querySelectorAll(".seg button").forEach(function (btn) { btn.onclick = function () { favTab = btn.dataset.t; favorites(); }; });
  }


  /* ---------- Aide au prédicateur ----------
     Données : predicateur.js (window.PREDIC). Les interprétations sont les mots du Prophète
     DIZOLELE-MPUNGU WAFIDUSWA Isaac tels que les rapports les ont notés (ou un résumé, signalé). */
  var P = window.PREDIC || { themes: {}, sermons: [] };
  var PROPHETE = "le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac";
  var pById = {};
  P.sermons.forEach(function (s) { pById[s.id] = s; });
  var CIRC = [["deuil", "Deuil"], ["visite", "Visite d'une paroisse"], ["reception", "Accueil, réception"], ["anniversaire", "Anniversaire"], ["alliance", "Fête de l'Alliance"],
    ["delivrance", "Fête de la délivrance"], ["revoir", "Culte d'au revoir"], ["serviteurs", "Réunion des serviteurs"]];
  var CIRC_Q = { deuil: ["deces", "mort", "deuil"], visite: ["visite"], reception: ["reception", "accueil"], anniversaire: ["anniversaire"], alliance: ["alliance"],
    delivrance: ["delivrance", "paque"], revoir: ["revoir"], serviteurs: ["serviteur", "chefs d'entites", "session"] };
  function sRef(s) { return s.ref.replace(/\s*:\s*/g, ":").replace(/\s*[–-]\s*/g, "-").replace(/^Deut\.? /, "Deutéronome ").replace(/^Esaïe/, "Isaïe").replace(/\s+/g, " ").replace(/(\d)\.(\d)/, "$1:$2"); }
  function segLabel(g) { var b = byId[g.b]; return b.name + " " + g.c + ":" + g.v1 + (g.v2 > g.v1 ? "-" + g.v2 : ""); }
  function segsLabel(s) { return s.segs.map(segLabel).join(" ; "); }
  function sMeta(s) { return [s.date, s.place, s.occasion].filter(Boolean).join(" · "); }
  function allParas(s) { var a = []; s.sections.forEach(function (x) { a = a.concat(x.paras); }); return a; }
  // la manière du Prophète : « Il s'agit de… », « En effet… », « En ce qui nous concerne… », « Ainsi… »
  function steps(s) {
    var a = allParas(s), r = { sujet: null, nous: null, ainsi: null };
    r.sujet = a[0] || null;
    for (var i = 0; i < a.length; i++) if (/^(En ce qui nous concerne|Quant à nous|Pour nous|Dans notre génération|A notre tour|À notre tour|Nous devons)/i.test(a[i])) { r.nous = a[i]; break; }
    for (var j = a.length - 1; j > 0; j--) if (/^(Ainsi|Pour finir|En bref|Ouvrons|KCCISTE)/i.test(a[j])) { r.ainsi = a[j]; break; }
    return r;
  }
  function keyLine(s) {
    if (s.key) return s.key;
    var st = steps(s), t = st.nous || st.ainsi || st.sujet || "";
    var m = t.match(/^.{40,220}?[.!?](\s|$)/);
    return m ? m[0].trim() : (t.length > 220 ? t.slice(0, 217) + "…" : t);
  }
  function sermonCard(s) {
    return '<a class="pr-card" href="#/precher/p/' + s.id + '"><div class="pr-ref">' + esc(sRef(s)) + '</div>' +
      '<div class="pr-meta">' + esc(sMeta(s) || "Enseignement du Prophète") + '</div>' +
      '<p>« ' + esc(keyLine(s)) + ' »</p>' + (s.kind === "resume" ? '<span class="pr-tag">résumé</span>' : '') + '</a>';
  }
  function findSermons(q, theme, circ) {
    var nq = q ? norm(q) : "";
    return P.sermons.filter(function (s) {
      if (theme && s.tags.indexOf(theme) === -1) return false;
      if (circ) { var o = norm(s.occasion + " " + s.place); if (!CIRC_Q[circ].some(function (w) { return o.indexOf(w) !== -1; })) return false; }
      if (!nq) return true;
      var hay = s._n || (s._n = norm([s.ref, segsLabel(s), s.date, s.place, s.occasion, s.title || "", s.tags.map(function (t) { return P.themes[t]; }).join(" "), allParas(s).join(" ")].join(" ")));
      return nq.split(" ").every(function (w) { return !w || hay.indexOf(w) !== -1; });
    });
  }
  var prState = { q: "", theme: "", circ: "" };
  function precher() {
    setTop("Aide au prédicateur", "Prêcher");
    var h = '<section class="hero pr-hero"><div class="eyebrow">À la manière du Prophète</div>' +
      '<p>Choisissez un thème ou une circonstance, ou écrivez un mot. Vous recevez un texte à prêcher et l\'interprétation qu\'en a donnée ' + PROPHETE + ', avec sa source.</p>' +
      '<div class="hero-actions"><button class="pill gold" id="pr-rand">' + ICON.play + 'Un texte pour aujourd\'hui</button><a class="pill" href="#/precher/methode">' + ICON.book + 'Comment prêcher</a></div></section>' +
      '<div class="tools">' +
        '<a href="#/precher/carnet"><b>Mon carnet</b><span>' + plural(Object.keys(S.carnet).length, "prédication") + '</span></a>' +
        '<a href="#/precher/plans"><b>Plans prêts</b><span>Deuil, mariage, jeunes…</span></a>' +
        '<a href="#/precher/check"><b>Avant de monter</b><span>La liste à vérifier</span></a>' +
        '<a href="#/precher/methode"><b>Comment prêcher</b><span>Objectifs et méthode</span></a></div>' +
      '<div class="section-title"><h2>Ce que le Prophète a prêché</h2></div>' +
      '<label class="search-box">' + ICON.search + '<input id="pr-q" type="search" placeholder="Ex. deuil, alliance, idoles, Psaume 136" autocomplete="off" enterkeyhint="search"></label>' +
      '<div class="opt">Thèmes</div><div class="choice" id="pr-th">' + Object.keys(P.themes).map(function (t) {
        return '<button data-t="' + t + '" class="' + (prState.theme === t ? "on" : "") + '">' + esc(P.themes[t]) + '</button>'; }).join("") + '</div>' +
      '<div class="opt">Circonstance du culte</div><div class="choice" id="pr-ci">' + CIRC.map(function (c) {
        return '<button data-c="' + c[0] + '" class="' + (prState.circ === c[0] ? "on" : "") + '">' + esc(c[1]) + '</button>'; }).join("") + '</div>' +
      '<div id="pr-res"></div>';
    view.innerHTML = h;
    var input = $("#pr-q"), res = $("#pr-res"), timer;
    input.value = prState.q;
    function run() {
      prState.q = input.value.trim();
      var list = findSermons(prState.q, prState.theme, prState.circ), any = prState.q || prState.theme || prState.circ;
      var r = '<div class="section-title"><h2>' + (any ? plural(list.length, "prédication") + " du Prophète" : "Toutes ses prédications (" + list.length + ")") + '</h2></div>';
      if (!list.length) r += '<div class="empty">' + ICON.search + '<div>Aucune prédication du Prophète sur ce sujet dans l\'application.<br>Essayez un autre mot ou un thème.</div></div>';
      list.forEach(function (s) { r += sermonCard(s); });
      res.innerHTML = r;
    }
    input.oninput = function () { clearTimeout(timer); timer = setTimeout(run, 180); };
    view.querySelectorAll("#pr-th button").forEach(function (b) { b.onclick = function () { prState.theme = prState.theme === b.dataset.t ? "" : b.dataset.t; view.querySelectorAll("#pr-th button").forEach(function (x) { x.classList.toggle("on", x.dataset.t === prState.theme); }); run(); }; });
    view.querySelectorAll("#pr-ci button").forEach(function (b) { b.onclick = function () { prState.circ = prState.circ === b.dataset.c ? "" : b.dataset.c; view.querySelectorAll("#pr-ci button").forEach(function (x) { x.classList.toggle("on", x.dataset.c === prState.circ); }); run(); }; });
    $("#pr-rand").onclick = function () {
      var list = P.sermons.filter(function (s) { return s.kind !== "resume"; });
      var d = new Date(), day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
      location.hash = "#/precher/p/" + list[day % list.length].id;
    };
    run();
  }
  function versesHtml(s) {
    var h = "";
    s.segs.forEach(function (g) {
      var b = byId[g.b];
      h += '<div class="pr-seg"><a class="pr-open" href="#/lire/' + g.b + '/' + g.c + '/' + g.v1 + '">' + esc(segLabel(g)) + ICON.right + '</a>';
      for (var v = g.v1; v <= g.v2; v++) { var t = verse(b, g.c, v); if (t) h += '<span><sup>' + v + '</sup>' + esc(t) + '</span> '; }
      h += '</div>';
    });
    return h;
  }
  function sermonPage(id) {
    var s = pById[id]; if (!s) return precher();
    setTop("Prédication du Prophète", sRef(s), "#/precher");
    var st = steps(s), label = segsLabel(s), differs = (label.replace(/^[1-3I]+\s/, "").match(/\d+/g) || []).join(".") !== (sRef(s).replace(/^[1-3I]+\s/, "").match(/\d+/g) || []).join(".");
    var h = '<article class="pr-page"><div class="pr-meta big">' + esc(sMeta(s) || "Enseignement du Prophète") + '</div>' +
      (s.title ? '<h2 class="pr-title">' + esc(s.title) + '</h2>' : '') +
      '<div class="pr-chips">' + s.tags.map(function (t) { return '<span>' + esc(P.themes[t]) + '</span>'; }).join("") + '</div>' +
      '<h3>Le texte (Bible du Rabbinat)</h3>' + (differs ? '<p class="hint">Le Prophète a lu ' + esc(sRef(s)) + ' ; dans la Bible du Rabbinat, ce passage se trouve en ' + esc(label) + '.</p>' : '') +
      '<div class="pr-verses">' + versesHtml(s) + '</div>';
    if (s.kind !== "resume" && st.sujet) {
      h += '<h3>Sa manière, en 3 temps</h3><p class="hint">Phrases du Prophète tirées de cette prédication, rangées selon la façon dont il prêchait.</p><ol class="pr-steps">' +
        '<li><b>Ce que dit le texte</b><q>' + esc(st.sujet) + '</q></li>' +
        (st.nous ? '<li><b>Ce que cela veut dire pour nous</b><q>' + esc(st.nous) + '</q></li>' : '') +
        (st.ainsi ? '<li><b>L\'appel à la fin</b><q>' + esc(st.ainsi) + '</q></li>' : '') + '</ol>';
    }
    s.sections.forEach(function (x) {
      h += '<h3>' + esc(s.kind === "resume" ? x.title : (x.title === "Interprétation" ? "Son interprétation" : x.title)) + '</h3><div class="pr-text">' +
        x.paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join("") + '</div>';
    });
    h += '<div class="pr-source"><b>Source</b>' + esc(s.source) + '.' + (s.kind === "resume" ? ' Ce texte est un résumé, pas les mots exacts du Prophète.' : ' Paroles du Prophète telles que le rapport les a notées ; passages repris tels quels.') + '</div>' +
      '<div class="hero-actions"><button class="pill gold" id="pr-share">' + ICON.share + 'Partager</button><a class="pill dark" href="#/precher/methode">' + ICON.book + 'Comment prêcher</a></div></article>';
    view.innerHTML = h;
    $("#pr-share").onclick = function () {
      share(sRef(s) + "\n" + (sMeta(s) ? sMeta(s) + "\n" : "") + "\nInterprétation du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac :\n« " + keyLine(s) + " »\n\n(Application Tanakh · Je suis KCCiste)");
    };
  }
  function methode() {
    setTop("Aide au prédicateur", "Comment prêcher", "#/precher");
    var Q = function (t, src) { return '<blockquote class="pr-q">' + esc(t) + '<cite>' + esc(src) + '</cite></blockquote>'; };
    var h = '<article class="pr-page">' +
      '<h3>Viser l\'un des cinq objectifs</h3><ol class="pr-list"><li>Révéler à l\'humanité l\'unique vrai Dieu, l\'Éternel.</li><li>Convertir les âmes perdues à l\'Éternel Dieu.</li><li>Amener les hommes à obéir à la Parole de l\'Éternel Dieu et à exécuter sa loi.</li><li>Préserver les adeptes contre les fausses doctrines.</li><li>Apprendre aux fidèles à vivre dans la crainte de l\'Éternel afin de mériter le royaume des cieux.</li></ol>' +
      Q("Nous recommandons donc à tout serviteur placé devant le peuple de Dieu pour prêcher en n'importe quelle circonstance, de canaliser sa leçon, dans l'un de ces objectifs.", "Circulaire du Chef Spirituel, 2014 (« les 5 objectifs »)") +
      '<h3>Prêcher avec la Torah</h3>' +
      Q("Notre Eglise, pour éviter les confusions crées par des traducteurs, a adopté la Torah, bible Hébraïque ou la bible des hébreux qui commence par GENESE pour se terminer au 2ème LIVRE DES CHRONIQUES.", "Séminaire de formation des serviteurs, 26 avril 2014") +
      Q("Je ne me mettrai qu'à prêcher la parole de l'Eternel, c.à.d. la vérité divine se trouvant dans la bible.", "Serment du Prophète") +
      Q("Pour sauver, c'est la parole qui prime mais pas les miracles.", "Séminaire de la jeunesse, 14-17 août 2012") +
      Q("C'est une grande erreur de prétendre faire le travail de l'Eternel sans présenter son nom.", "Matadi, réunion des serviteurs, 7 mai 2012") +
      Q("KCCISTE, tu ne dois pas avoir honte de prêcher l'Eternel.", "Nlemba, sabbat du 12 mai 2012") +
      '<h3>La manière du Prophète</h3><p class="hint">Ce plan n\'est pas une règle écrite par le Prophète. C\'est une aide : on le retrouve dans ses prédications notées entre 2005 et 2012.</p>' +
      '<ol class="pr-steps"><li><b>Lire le texte</b>dans la Torah (Bible du Rabbinat), puis dire en une phrase de quoi il s\'agit : « Il s\'agit de… ».</li>' +
      '<li><b>Expliquer le texte dans son temps</b>: qui parle, à qui, dans quelle situation vivait Israël, ce que l\'Éternel voulait (« En effet… », « Il importe de souligner… »).</li>' +
      '<li><b>Dire ce que cela veut dire pour nous</b>: « En ce qui nous concerne… ». Le Prophète relie le texte à l\'unique vrai Dieu, à l\'Oracle du 15 avril 2003, à l\'Alliance, au Psaume 136, et à la vie des fidèles.</li>' +
      '<li><b>Donner un exemple vécu</b>: il raconte souvent un fait de sa vie ou de l\'histoire de l\'Église, avec des mots simples.</li>' +
      '<li><b>Finir par un appel clair</b>: « Ainsi… » : ce que chacun doit faire dès aujourd\'hui (servir l\'Éternel seul, garder sa loi, rester fidèle).</li></ol>' +
      '<div class="pr-source"><b>Sources</b>Circulaire « les 5 objectifs » (2014) ; Serment du Prophète ; séminaires de 2012 et 2014 ; rapport de la tournée au Bas-Congo (2012). Archives de l\'Église (DIPARVIE).</div>' +
      '<div class="hero-actions"><a class="pill gold" href="#/precher">' + ICON.search + 'Chercher un texte à prêcher</a></div></article>';
    view.innerHTML = h;
  }
  // prédications du Prophète qui couvrent un verset
  function sermonsOn(bid, c, v) {
    return P.sermons.filter(function (s) { return s.segs.some(function (g) { return g.b === bid && g.c === c && v >= g.v1 && v <= g.v2; }); });
  }


  /* ---------- Outils du prédicateur : carnet, plans, histoire des livres, versets liés, mode chaire, liste ---------- */
  var HIST = window.HISTOIRE || {}, PLANS = window.PLANS || [], CHECK = window.CHECK || [], LIENS = window.LIENS || {};
  var planById = {}; PLANS.forEach(function (p) { planById[p.id] = p; });
  if (!S.carnet) S.carnet = {};
  var SALUT = "Na kombo na Nkolo Yawe... kimia !";
  var STEPS = [["priere", "Prière avant la prédication", "Demandez à l'Éternel que sa Parole passe bien."],
    ["histoire", "L'histoire du verset", "Racontez simplement : qui parle, à qui, ce qui se passe."],
    ["lien", "Le lien avec notre époque", "Ce que ce texte veut dire pour nous aujourd'hui."],
    ["interpellation", "L'interpellation", "Descendez lentement vers l'auditeur : une question, un appel."],
    ["priereFin", "Prière finale", "Terminez par « Qu'il en soit ainsi par ton Saint Nom. Alléluia ! »"]];
  // repérer un passage écrit à la main : « Psaume 136:1-9 », « 2 Samuel 12 16-23 », « deut 6:4 »
  var bookKeys = B.books.map(function (b) { return [norm(b.name).replace(/[^a-z0-9 ]/g, ""), b]; });
  function parseRef(txt) {
    var m = norm(txt || "").replace(/[–—]/g, "-").match(/^\s*([1-3]?\s*[a-z][a-z ]*?)\.?\s*(\d+)\s*(?:[:., ]\s*(\d+)(?:\s*-\s*(\d+))?)?\s*$/);
    if (!m) return null;
    var name = m[1].replace(/\s+/g, " ").trim(), b = null;
    if (name === "psaume") name = "psaumes";
    for (var i = 0; i < bookKeys.length; i++) if (bookKeys[i][0] === name) { b = bookKeys[i][1]; break; }
    if (!b) for (var j = 0; j < bookKeys.length; j++) if (bookKeys[j][0].indexOf(name) === 0) { b = bookKeys[j][1]; break; }
    if (!b) return null;
    var c = +m[2], ch = b.chapters[c - 1]; if (!ch) return null;
    var v1 = m[3] ? +m[3] : 1, v2 = m[4] ? +m[4] : (m[3] ? v1 : ch.length);
    v2 = Math.min(v2, ch.length); if (v1 < 1 || v1 > v2) return null;
    return { b: b.id, c: c, v1: v1, v2: v2 };
  }
  function refLabel(r) { return byId[r.b].name + " " + r.c + ":" + r.v1 + (r.v2 > r.v1 ? "-" + r.v2 : ""); }
  function refVerses(r, big) {
    var b = byId[r.b], h = "";
    for (var v = r.v1; v <= r.v2; v++) { var t = verse(b, r.c, v); if (t) h += '<span><sup>' + v + '</sup>' + esc(t) + '</span> '; }
    return h;
  }
  function histCard(bid, open) {
    var h = HIST[bid]; if (!h) return "";
    return '<details class="hist"' + (open ? " open" : "") + '><summary>' + ICON.book + '<span>L\'histoire du livre : ' + esc(byId[bid].name) + '</span>' + ICON.right + '</summary>' +
      '<dl><dt>Qui l\'a écrit ?</dt><dd>' + esc(h.qui) + '</dd><dt>Quand ?</dt><dd>' + esc(h.quand) + '</dd><dt>À qui ?</dt><dd>' + esc(h.aQui) + '</dd>' +
      '<dt>Pourquoi ?</dt><dd>' + esc(h.pourquoi) + '</dd><dt>À retenir</dt><dd>' + esc(h.retenir) + '</dd></dl>' +
      '<p class="hint">Quand l\'auteur ou la date ne sont pas sûrs, c\'est dit. « Tradition juive » renvoie surtout au Talmud.</p></details>';
  }
  function liensOf(bid, c, v) {
    return (LIENS[bid + "." + c + "." + v] || []).map(function (k) {
      var m = k.match(/^(.+)\.(\d+)\.(\d+)(?:-(\d+))?$/), b = m && byId[m[1]]; if (!b) return null;
      var r = { b: m[1], c: +m[2], v1: +m[3], v2: +(m[4] || m[3]) };
      return verse(b, r.c, r.v1) ? r : null;
    }).filter(Boolean);
  }
  function liensHtml(bid, c, v, max) {
    var l = liensOf(bid, c, v); if (!l.length) return "";
    return '<div class="opt">Versets liés</div>' + l.slice(0, max || 6).map(function (r) {
      var t = verse(byId[r.b], r.c, r.v1);
      return '<a class="pr-mini" href="#/lire/' + r.b + '/' + r.c + '/' + r.v1 + '"><b>' + esc(refLabel(r)) + '</b><span>' + esc(t.length > 120 ? t.slice(0, 117) + "…" : t) + '</span></a>';
    }).join("") + (l.length > (max || 6) ? '<p class="hint">' + (l.length - (max || 6)) + ' autre(s) passage(s) lié(s).</p>' : "");
  }

  /* --- Mon carnet --- */
  function newId() { return "n" + Date.now().toString(36); }
  function carnetList() {
    return Object.keys(S.carnet).map(function (k) { return S.carnet[k]; }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
  }
  function carnet() {
    setTop("Aide au prédicateur", "Mon carnet", "#/precher");
    var l = carnetList();
    var h = '<p class="hint">Vos prédications restent dans ce téléphone, même sans Internet. Le plan suit l\'ordre : salutation « ' + esc(SALUT) + ' », lecture, prière, histoire du verset, lien avec notre époque, interpellation, prière finale.</p>' +
      '<div class="hero-actions" style="margin:4px 0 16px"><button class="pill gold" id="c-new">' + ICON.note + 'Nouvelle prédication</button><a class="pill dark" href="#/precher/plans">' + ICON.book + 'Partir d\'un plan prêt</a></div>';
    if (!l.length) h += '<div class="empty">' + ICON.note + '<div>Votre carnet est vide.<br>Commencez une prédication ou partez d\'un plan prêt.</div></div>';
    l.forEach(function (n) {
      var r = n.ref && parseRef(n.ref);
      h += '<a class="pr-card" href="#/precher/carnet/' + n.id + '"><div class="pr-ref">' + esc(n.titre || "Sans titre") + '</div><div class="pr-meta">' + esc([r ? refLabel(r) : n.ref, n.circ, n.date].filter(Boolean).join(" · ")) + '</div>' +
        (n.message ? '<p>« ' + esc(n.message) + ' »</p>' : '') + '</a>';
    });
    view.innerHTML = h;
    $("#c-new").onclick = function () { var id = newId(); S.carnet[id] = { id: id, titre: "", updated: Date.now(), date: new Date().toLocaleDateString("fr-FR") }; save(); location.hash = "#/precher/carnet/" + id; };
  }
  function fromPlan(p) {
    var id = newId(), t = p.texte;
    S.carnet[id] = { id: id, titre: p.titre, circ: p.circ.split(",")[0], ref: refLabel(t), message: p.message, priere: p.priere, histoire: p.histoire, lien: p.lien,
      interpellation: p.interpellation, priereFin: p.priereFin, duree: 20, date: new Date().toLocaleDateString("fr-FR"), updated: Date.now(), plan: p.id };
    save(); return id;
  }
  function carnetEdit(id) {
    var n = S.carnet[id]; if (!n) return carnet();
    setTop("Mon carnet", n.titre || "Nouvelle prédication", "#/precher/carnet");
    function field(k, label, hint, rows) {
      return '<label class="c-field"><b>' + esc(label) + '</b>' + (hint ? '<span>' + esc(hint) + '</span>' : '') +
        (rows ? '<textarea data-k="' + k + '" rows="' + rows + '">' + esc(n[k] || "") + '</textarea>' : '<input data-k="' + k + '" value="' + esc(n[k] || "") + '">') + '</label>';
    }
    var h = '<div class="c-form">' + field("titre", "Titre", "", 0) +
      '<div class="c-row">' + field("circ", "Circonstance", "Ex. culte du sabbat, deuil", 0) + field("duree", "Durée (minutes)", "", 0) + '</div>' +
      '<div class="c-step"><i>1</i><div><b>Salutation</b><p class="c-fixed">« ' + esc(SALUT) + ' »</p></div></div>' +
      '<div class="c-step"><i>2</i><div style="flex:1">' + field("ref", "La lecture", "Écrivez le passage, ex. Psaume 136:1-9", 0) + '<div id="c-verses"></div></div></div>' +
      field("message", "Le message en une phrase", "La phrase que l'assemblée doit retenir", 2);
    STEPS.forEach(function (s, i) { h += '<div class="c-step"><i>' + (i + 3) + '</i><div style="flex:1">' + field(s[0], s[1], s[2], s[0] === "priere" || s[0] === "priereFin" ? 3 : 5) + '</div></div>'; });
    h += '</div><div class="hero-actions c-actions"><a class="pill gold" href="#/precher/chaire/' + id + '">' + ICON.play + 'Mode chaire</a><a class="pill dark" href="#/precher/check/' + id + '">✓ Avant de monter</a>' +
      '<button class="pill dark" id="c-share">' + ICON.share + 'Partager</button><button class="pill dark" id="c-del">' + ICON.x + 'Supprimer</button></div>';
    view.innerHTML = h;
    function showVerses() {
      var r = parseRef(n.ref), el = $("#c-verses");
      if (!n.ref) { el.innerHTML = ""; return; }
      if (!r) { el.innerHTML = '<p class="hint">Passage non reconnu. Écrivez par exemple « Josué 24:14-15 ».</p>'; return; }
      el.innerHTML = '<div class="pr-verses small"><a class="pr-open" href="#/lire/' + r.b + '/' + r.c + '/' + r.v1 + '">' + esc(refLabel(r)) + ICON.right + '</a>' + refVerses(r) + '</div>' + histCard(r.b) + liensHtml(r.b, r.c, r.v1, 4);
    }
    var t;
    view.querySelectorAll("[data-k]").forEach(function (el) {
      el.oninput = function () {
        n[el.dataset.k] = el.dataset.k === "duree" ? (parseInt(el.value, 10) || "") : el.value; n.updated = Date.now();
        clearTimeout(t); t = setTimeout(function () { save(); if (el.dataset.k === "ref") showVerses(); if (el.dataset.k === "titre") $("#top-title").textContent = n.titre || "Nouvelle prédication"; }, 300);
      };
    });
    showVerses();
    $("#c-share").onclick = function () { save(); share(carnetText(n)); };
    $("#c-del").onclick = function () {
      var b = $("#c-del");
      if (b.dataset.sure) { delete S.carnet[id]; save(); toast("Prédication supprimée"); location.hash = "#/precher/carnet"; }
      else { b.dataset.sure = "1"; b.innerHTML = ICON.x + "Toucher encore pour supprimer"; }
    };
  }
  function carnetText(n) {
    var r = parseRef(n.ref), out = [n.titre || "Prédication", [n.circ, n.date].filter(Boolean).join(" · "), "", SALUT, ""];
    if (n.ref) { out.push("Lecture : " + (r ? refLabel(r) : n.ref)); if (r) { var b = byId[r.b]; for (var v = r.v1; v <= r.v2; v++) out.push(v + ". " + verse(b, r.c, v)); } out.push(""); }
    if (n.message) out.push("Message : « " + n.message + " »", "");
    STEPS.forEach(function (s) { if (n[s[0]]) out.push(s[1].toUpperCase(), n[s[0]], ""); });
    out.push("(Préparé avec l'application Tanakh · Je suis KCCiste)");
    return out.join("\n");
  }

  /* --- Plans prêts --- */
  function plans() {
    setTop("Aide au prédicateur", "Plans prêts", "#/precher");
    var h = '<p class="hint">Des plans complets à adapter, sur le modèle : salutation, lecture, prière, histoire du verset, lien avec notre époque, interpellation. Ils sont rédigés pour vous aider ; ce ne sont pas des paroles du Prophète.</p>';
    PLANS.forEach(function (p) {
      h += '<a class="pr-card" href="#/precher/plan/' + p.id + '"><div class="pr-ref">' + esc(p.titre) + '</div><div class="pr-meta">' + esc(p.circ) + ' · ' + esc(refLabel(p.texte)) + '</div><p>« ' + esc(p.message) + ' »</p></a>';
    });
    view.innerHTML = h;
  }
  function planPage(id) {
    var p = planById[id]; if (!p) return plans();
    setTop("Plan prêt", p.titre.split(":")[0], "#/precher/plans");
    var t = p.texte, h = '<article class="pr-page"><h2 class="pr-title">' + esc(p.titre) + '</h2><div class="pr-meta big">' + esc(p.circ) + '</div>' +
      '<div class="pr-source" style="margin-top:6px"><b>Objectif visé</b>' + esc(p.objectif) + '</div>' +
      '<h3>1. Salutation</h3><p class="c-fixed">« ' + esc(SALUT) + ' »</p>' +
      '<h3>2. Lecture : ' + esc(refLabel(t)) + '</h3>' + (t.note ? '<p class="hint">' + esc(t.note) + '.</p>' : '') +
      '<div class="pr-verses"><a class="pr-open" href="#/lire/' + t.b + '/' + t.c + '/' + t.v1 + '">Ouvrir dans la Bible' + ICON.right + '</a>' + refVerses(t) + '</div>' +
      '<div class="pr-q" style="margin-top:12px"><b>Le message en une phrase</b><br>« ' + esc(p.message) + ' »</div>' +
      '<h3>3. Prière avant la prédication</h3><p class="pr-p">' + esc(p.priere) + '</p>' +
      '<h3>4. L\'histoire du verset</h3><p class="pr-p">' + esc(p.histoire) + '</p>' + histCard(t.b) +
      '<h3>5. Le lien avec notre époque</h3><p class="pr-p">' + esc(p.lien) + '</p>' +
      '<h3>6. L\'interpellation</h3><p class="pr-p">' + esc(p.interpellation) + '</p>' +
      '<h3>7. Prière finale</h3><p class="pr-p">' + esc(p.priereFin) + '</p>' +
      '<h3>Autres textes possibles</h3>' + p.autres.map(function (r) { return '<a class="pr-mini" href="#/lire/' + r.b + '/' + r.c + '/' + r.v1 + '"><b>' + esc(refLabel(r)) + '</b><span>' + esc(verse(byId[r.b], r.c, r.v1).slice(0, 110)) + '…</span></a>'; }).join("");
    var ps = (p.prophete || []).map(function (i) { return pById[i]; }).filter(Boolean);
    if (ps.length) h += '<h3>Le Prophète a prêché sur ce sujet</h3>' + ps.map(function (s) { return '<a class="pr-mini" href="#/precher/p/' + s.id + '"><b>' + esc(sRef(s)) + '</b><span>' + esc(sMeta(s)) + '</span></a>'; }).join("");
    h += '<div class="hero-actions" style="margin-top:18px"><button class="pill gold" id="p-use">' + ICON.note + 'Copier dans mon carnet</button><button class="pill dark" id="p-chaire">' + ICON.play + 'Mode chaire</button></div></article>';
    view.innerHTML = h;
    $("#p-use").onclick = function () { var nid = fromPlan(p); toast("Ajouté à votre carnet"); location.hash = "#/precher/carnet/" + nid; };
    $("#p-chaire").onclick = function () { var nid = fromPlan(p); location.hash = "#/precher/chaire/" + nid; };
  }

  /* --- Avant de monter en chaire --- */
  function checkPage(id) {
    var n = id && S.carnet[id], st = n ? (n.checks = n.checks || {}) : (S.checks = S.checks || {});
    setTop("Aide au prédicateur", "Avant de monter", n ? "#/precher/carnet/" + id : "#/precher");
    var h = '<p class="hint">' + (n ? "Pour : " + esc(n.titre || "votre prédication") + ". " : "") + 'Cochez chaque point avant de prêcher.</p><div class="checks">';
    CHECK.forEach(function (c, i) {
      h += '<label class="check' + (st[i] ? " on" : "") + '"><input type="checkbox" data-i="' + i + '"' + (st[i] ? " checked" : "") + '><span class="box">✓</span><div><b>' + esc(c.t) + '</b>' + (c.s ? '<small>' + esc(c.s) + '</small>' : '') + '</div></label>';
    });
    h += '</div><p class="hint" id="ck-n"></p><div class="hero-actions"><button class="pill dark" id="ck-reset">Tout décocher</button>' + (n ? '<a class="pill gold" href="#/precher/chaire/' + id + '">' + ICON.play + 'Mode chaire</a>' : '') + '</div>';
    view.innerHTML = h;
    function count() { var k = CHECK.filter(function (_, i) { return st[i]; }).length; $("#ck-n").textContent = k + " sur " + CHECK.length + " points vérifiés" + (k === CHECK.length ? " : vous êtes prêt." : "."); }
    view.querySelectorAll(".check input").forEach(function (cb) { cb.onchange = function () { if (cb.checked) st[cb.dataset.i] = 1; else delete st[cb.dataset.i]; cb.parentNode.classList.toggle("on", cb.checked); save(); count(); }; });
    $("#ck-reset").onclick = function () { Object.keys(st).forEach(function (k) { delete st[k]; }); save(); checkPage(id); };
    count();
  }

  /* --- Mode chaire --- */
  var chaire = { el: null, timer: null, start: 0, acc: 0, run: false, lock: null };
  function keepOn(on) {
    if (bridge && bridge.keepScreenOn) { try { bridge.keepScreenOn(on); } catch (e) {} }
    else if (navigator.wakeLock) {
      if (on) navigator.wakeLock.request("screen").then(function (l) { chaire.lock = l; }).catch(function () {});
      else if (chaire.lock) { chaire.lock.release(); chaire.lock = null; }
    }
  }
  function fmt(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function closeChaire() {
    if (!chaire.el) return false;
    clearInterval(chaire.timer); chaire.el.remove(); chaire.el = null; keepOn(false); document.body.classList.remove("in-chaire");
    return true;
  }
  function chairePage(id) {
    var n = S.carnet[id]; if (!n) return carnet();
    closeChaire();
    var r = parseRef(n.ref), size = S.chaireSize || 26, target = (parseInt(n.duree, 10) || 20) * 60000;
    var h = '<div class="ch-bar"><button id="ch-x" aria-label="Fermer">' + ICON.x + '</button><button id="ch-t" class="ch-time">' + ICON.play + '<span id="ch-clock">0:00</span><small>/ ' + fmt(target) + '</small></button>' +
      '<button id="ch-r" aria-label="Remettre à zéro">↺</button><button id="ch-m" aria-label="Plus petit">A−</button><button id="ch-p" aria-label="Plus grand">A+</button></div><div class="ch-body" id="ch-body">' +
      '<h1>' + esc(n.titre || "Prédication") + '</h1><p class="ch-salut">« ' + esc(SALUT) + ' »</p>';
    if (n.ref) h += '<h2>Lecture : ' + esc(r ? refLabel(r) : n.ref) + '</h2>' + (r ? '<div class="ch-verses">' + refVerses(r) + '</div>' : '');
    if (n.message) h += '<div class="ch-msg">' + esc(n.message) + '</div>';
    STEPS.forEach(function (s) { if (n[s[0]]) h += '<h2>' + esc(s[1]) + '</h2><p>' + esc(n[s[0]]).replace(/\n/g, "<br>") + '</p>'; });
    h += '<p class="ch-end">Fin</p></div>';
    var el = document.createElement("div"); el.className = "chaire"; el.innerHTML = h; document.body.appendChild(el); chaire.el = el;
    document.body.classList.add("in-chaire");
    var body = el.querySelector("#ch-body"); body.style.fontSize = size + "px";
    chaire.acc = 0; chaire.run = false;
    keepOn(true);
    function tick() {
      var ms = chaire.acc + (chaire.run ? Date.now() - chaire.start : 0);
      el.querySelector("#ch-clock").textContent = fmt(ms);
      el.querySelector("#ch-t").className = "ch-time" + (chaire.run ? " on" : "") + (ms > target ? " over" : ms > target - 120000 ? " near" : "");
    }
    chaire.timer = setInterval(tick, 500);
    el.querySelector("#ch-t").onclick = function () {
      if (chaire.run) { chaire.acc += Date.now() - chaire.start; chaire.run = false; } else { chaire.start = Date.now(); chaire.run = true; }
      tick();
    };
    el.querySelector("#ch-r").onclick = function () { chaire.acc = 0; chaire.run = false; tick(); };
    el.querySelector("#ch-x").onclick = function () { closeChaire(); history.back(); };
    function setSize(d) { size = Math.max(18, Math.min(48, size + d)); S.chaireSize = size; save(); body.style.fontSize = size + "px"; }
    el.querySelector("#ch-m").onclick = function () { setSize(-2); };
    el.querySelector("#ch-p").onclick = function () { setSize(2); };
    tick();
  }

  /* ---------- Feuilles ---------- */
  function openSheet(html, onClose) {
    var sh = $("#sheet"), bd = $("#backdrop");
    sh.innerHTML = '<div class="grab"></div>' + html; sh.hidden = false; bd.hidden = false;
    closeSheet.cb = onClose;
    bd.onclick = closeSheet;
    return sh;
  }
  function closeSheet() {
    $("#sheet").hidden = true; $("#backdrop").hidden = true;
    var cb = closeSheet.cb; closeSheet.cb = null; if (cb) cb();
  }
  window.__bibleBack = function () {
    if (!$("#sheet").hidden) { closeSheet(); return true; }
    if (closeChaire()) { history.back(); return true; }
    return false;
  };

  function verseSheet(b, c, v, el) {
    var k = b.id + "." + c + "." + v, t = verse(b, c, v), text = "« " + t + " »\n— " + ref(b, c, v) + " (Bible du Rabbinat)";
    el.classList.add("sel");
    var cols = ["jaune", "vert", "bleu", "rose"];
    var h = '<h3>' + esc(ref(b, c, v)) + '</h3><p class="quote">' + esc(t) + '</p><div class="colors">' +
      cols.map(function (cl) { return '<button data-c="' + cl + '" class="' + (S.hl[k] === cl ? "on" : "") + '" style="background:var(--hl-' + cl + ')" aria-label="Surligner ' + cl + '"></button>'; }).join("") +
      '<button class="none" data-c="" aria-label="Sans couleur">' + ICON.x + '</button></div><div class="actions">' +
      '<button id="a-fav" class="' + (S.fav[k] ? "on" : "") + '">' + ICON.star + (S.fav[k] ? "Retirer" : "Favori") + '</button>' +
      '<button id="a-copy">' + ICON.copy + 'Copier</button><button id="a-share">' + ICON.share + 'Partager</button><button id="a-note">' + ICON.note + 'Note</button></div>';
    var on = sermonsOn(b.id, c, v);
    h += liensHtml(b.id, c, v, 5);
    if (on.length) h += '<div class="opt">Le Prophète a prêché sur ce passage</div>' + on.map(function (s) {
      return '<a class="pr-mini" href="#/precher/p/' + s.id + '"><b>' + esc(sRef(s)) + '</b><span>' + esc(sMeta(s) || "Enseignement du Prophète") + '</span></a>'; }).join("");
    var sh = openSheet(h, function () { el.classList.remove("sel"); });
    function refresh() {
      el.className = "v" + (S.hl[k] ? " hl-" + S.hl[k] : "") + (S.fav[k] ? " fav" : "");
    }
    sh.querySelectorAll(".colors button").forEach(function (bt) { bt.onclick = function () {
      if (bt.dataset.c) S.hl[k] = bt.dataset.c; else delete S.hl[k];
      save(); refresh(); closeSheet();
    }; });
    $("#a-fav").onclick = function () {
      if (S.fav[k]) { delete S.fav[k]; toast("Retiré des favoris"); } else { S.fav[k] = Date.now(); toast("Ajouté aux favoris"); }
      save(); refresh(); closeSheet();
    };
    $("#a-copy").onclick = function () { copy(text); closeSheet(); };
    $("#a-share").onclick = function () { closeSheet(); share(text); };
    $("#a-note").onclick = function () {
      var s2 = openSheet('<h3>Note · ' + esc(ref(b, c, v)) + '</h3><p class="quote">' + esc(t) + '</p><textarea class="note-input" id="note" placeholder="Votre réflexion sur ce verset…">' + esc(S.notes[k] || "") + '</textarea><button class="btn" id="note-ok">Enregistrer</button>',
        function () { el.classList.remove("sel"); });
      setTimeout(function () { $("#note").focus(); }, 50);
      $("#note-ok").onclick = function () {
        var val = $("#note").value.trim();
        if (val) S.notes[k] = val; else delete S.notes[k];
        save(); toast(val ? "Note enregistrée" : "Note supprimée"); closeSheet();
      };
    };
  }

  function openSettings() {
    function choice(name, opts) {
      return '<div class="choice" data-name="' + name + '">' + opts.map(function (o) { return '<button data-val="' + o[0] + '" class="' + (S[name] === o[0] ? "on" : "") + '">' + o[1] + '</button>'; }).join("") + '</div>';
    }
    var h = '<h3>Affichage</h3><div class="opt">Thème</div>' + choice("theme", [["clair", "Clair"], ["sepia", "Sépia"], ["sombre", "Nuit"]]) +
      '<div class="opt">Police</div>' + choice("font", [["serif", "Classique"], ["sans", "Moderne"]]) +
      '<div class="opt">Mise en page</div>' + choice("layout", [["texte", "Paragraphe"], ["lignes", "Un verset par ligne"]]) +
      '<div class="opt">Taille du texte</div><div class="size-row"><span class="a1">A</span><input type="range" id="size" min="15" max="30" value="' + S.size + '"><span class="a2">A</span></div>' +
      '<div class="preview">Au commencement, Dieu créa le ciel et la terre.</div>' +
      '<p class="about">Texte : <b>Bible du Rabbinat</b>, traduction française sous la direction du Grand-Rabbin Zadoc Kahn (texte original de 1899, domaine public). ' +
      'Le Tanakh complet : la Torah (5 livres), les Prophètes (Nevi\'im) et les Écrits (Ketouvim), 39 livres, 929 chapitres.<br>Application Je suis KCCiste.</p>';
    var sh = openSheet(h);
    sh.querySelectorAll(".choice").forEach(function (grp) {
      grp.querySelectorAll("button").forEach(function (bt) { bt.onclick = function () {
        S[grp.dataset.name] = bt.dataset.val; save(); applyPrefs();
        grp.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === bt); });
        route();
      }; });
    });
    $("#size").oninput = function (e) { S.size = +e.target.value; applyPrefs(); };
    $("#size").onchange = save;
  }

  /* ---------- Navigation ---------- */
  function route() {
    var p = (location.hash || "#/").slice(2).split("/");
    if (!(p[0] === "precher" && p[1] === "chaire")) closeChaire();
    var tab = { "": "home", livres: "livres", livre: "livres", lire: "lire", recherche: "recherche", favoris: "favoris", precher: "precher" }[p[0]] || "home";
    document.querySelectorAll(".tabs a").forEach(function (a) { a.classList.toggle("on", a.dataset.tab === tab); });
    if (p[0] === "livres") books(p[1]);
    else if (p[0] === "livre") book(p[1]);
    else if (p[0] === "lire") reader(p[1], p[2], p[3]);
    else if (p[0] === "recherche") search(p[1] ? decodeURIComponent(p[1]) : "");
    else if (p[0] === "favoris") favorites();
    else if (p[0] === "precher") {
      if (p[1] === "p") sermonPage(p[2]); else if (p[1] === "methode") methode();
      else if (p[1] === "carnet") { if (p[2]) carnetEdit(p[2]); else carnet(); }
      else if (p[1] === "plans") plans(); else if (p[1] === "plan") planPage(p[2]);
      else if (p[1] === "check") checkPage(p[2]);
      else if (p[1] === "chaire") { carnetEdit(p[2]); chairePage(p[2]); }
      else precher();
    }
    else home();
  }
  window.addEventListener("hashchange", function () { closeSheet(); route(); if (!/^#\/lire\/.+\/.+\/\d+/.test(location.hash)) window.scrollTo(0, 0); });
  route();
})();
