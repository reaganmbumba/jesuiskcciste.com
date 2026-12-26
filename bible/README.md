# La Bible (application Android)

Application de lecture de la Bible du Rabbinat (traduction Zadoc Kahn, 1899, domaine public), hors connexion.

- Interface : `android/app/src/main/assets/www/` (index.html, app.css, app.js). Se teste dans un navigateur :
  `python3 -m http.server -d bible/android/app/src/main/assets/www` puis http://127.0.0.1:8000.
- Texte : `www/bible.js` (`window.BIBLE`, 39 livres dans l'ordre hébraïque), texte complet tiré de l'export public Sefaria (« Bible du Rabbinat 1899 [fr] »), comme `tanakh/`.
- Coquille Android : `MainActivity.java` (WebView + WebViewAssetLoader, pont `KCCBible` pour partager / copier).
- Construction : workflow `.github/workflows/bible-android.yml` → version GitHub `bible-apk-N` (La-Bible.apk + .aab).
