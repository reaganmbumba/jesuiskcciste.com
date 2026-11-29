# Éditions du studio

Le code du studio (`studio/desktop`, `studio/camera`, `studio/android`) est celui de **Je suis KCCiste Studio**.
Une édition est une autre identité (nom, icônes, chaîne YouTube, identifiants d'application) fabriquée à partir
du même code, au moment de la construction seulement :

    node studio/editions/appliquer.cjs pika-pende

Le script modifie `studio/` sur place : ne le lancez que dans un dossier de construction (GitHub Actions),
jamais avant un commit. Chaque remplacement de `edition.json` doit être trouvé ; sinon la construction
s'arrête, pour ne jamais publier une édition à moitié renommée.

| Édition | Workflow | Version GitHub |
|---|---|---|
| KCC Pika Pende Studio (paroisse de Pika Pende, Muanda) | `.github/workflows/studio-pika-pende.yml` | `studio-pika-pende-N` |

La régie Pika Pende s'installe à côté de Je suis KCCiste Studio (identifiant différent, réglages séparés).
L'appli caméra « Pika Pende Caméra » (`com.jesuiskcciste.studio.pikapende.camera`) s'installe aussi à côté de « KCC Studio Caméra ».
