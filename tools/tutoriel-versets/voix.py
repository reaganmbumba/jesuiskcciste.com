"""Voix du tutoriel vidéo « Versets par thème » (voix neuronale Microsoft, edge-tts).

Lancé par .github/workflows/tutoriel-versets.yml : chaque ligne « id|texte » de textes.txt
devient voix/<id>.mp3 (+ voix/<id>.json : début et fin de chaque phrase, pour les sous-titres).
"""
import asyncio, json, os, sys

import edge_tts

ICI = os.path.dirname(os.path.abspath(__file__))
VOIX = sys.argv[1] if len(sys.argv) > 1 else "fr-FR-VivienneMultilingualNeural"
VITESSE = "-6%"


async def dire(nom: str, texte: str, dossier: str) -> None:
    com = edge_tts.Communicate(texte, VOIX, rate=VITESSE)
    phrases = []
    with open(os.path.join(dossier, f"{nom}.mp3"), "wb") as f:
        async for c in com.stream():
            if c["type"] == "audio":
                f.write(c["data"])
            elif c["type"] in ("SentenceBoundary", "WordBoundary"):
                phrases.append({"type": c["type"], "debut": c["offset"] / 1e7, "duree": c["duration"] / 1e7, "texte": c["text"]})
    json.dump(phrases, open(os.path.join(dossier, f"{nom}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(nom, len(phrases))


async def main() -> None:
    dossier = os.path.join(ICI, "voix")
    os.makedirs(dossier, exist_ok=True)
    for ligne in open(os.path.join(ICI, "textes.txt"), encoding="utf-8"):
        if "|" in ligne:
            nom, texte = ligne.strip().split("|", 1)
            await dire(nom, texte, dossier)


if __name__ == "__main__":
    asyncio.run(main())
