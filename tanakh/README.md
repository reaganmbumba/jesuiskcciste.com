# Tanakh (application Android)

Copie de l'application « La Bible » (`bible/`), avec le Tanakh complet : la Torah, les Prophètes et les Écrits
(39 livres, 929 chapitres), texte de la Bible du Rabbinat (traduction Zadoc Kahn, 1899, domaine public).

- Texte : `android/app/src/main/assets/www/bible.js`, tiré de l'export public Sefaria
  (version « Bible du Rabbinat 1899 [fr] », source Wikisource), sans modification du texte.
- Identifiant Android : `com.jesuiskcciste.tanakh` (s'installe à côté de « La Bible »).
- Construction : workflow `.github/workflows/tanakh-android.yml` → version GitHub `tanakh-apk-N` (Tanakh.apk + .aab).
