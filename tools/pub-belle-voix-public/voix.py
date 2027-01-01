"""Voix de la vidéo publicitaire « La Belle Voix KCC » (edge-tts).

python voix.py <VOIX> <dossier> <vitesse> : chaque ligne « id|texte » de textes.txt
devient <dossier>/<id>.mp3. Lancé par .github/workflows/pub-belle-voix.yml.
"""
import asyncio, os, sys

import edge_tts

ICI = os.path.dirname(os.path.abspath(__file__))


async def main() -> None:
    voix, dossier, vitesse = sys.argv[1], os.path.join(ICI, sys.argv[2]), sys.argv[3]
    os.makedirs(dossier, exist_ok=True)
    for ligne in open(os.path.join(ICI, "textes.txt"), encoding="utf-8"):
        if "|" in ligne:
            nom, texte = ligne.strip().split("|", 1)
            await edge_tts.Communicate(texte, voix, rate=vitesse).save(os.path.join(dossier, f"{nom}.mp3"))
            print(voix, nom)


if __name__ == "__main__":
    asyncio.run(main())
