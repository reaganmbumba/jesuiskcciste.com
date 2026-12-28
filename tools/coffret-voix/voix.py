"""Vocaux d'exemple du coffret de l'alliance (/coffret/exemple), voix edge-tts."""
import asyncio
import edge_tts

TEXTS = {
    'fr': ('fr-FR-VivienneMultilingualNeural', "Maman, joyeux anniversaire ! C'est moi, Esther. Que l'Éternel te bénisse et te garde, chaque jour de ta nouvelle année. Merci pour tes prières et pour tout ce que tu fais pour nous. Je t'aime très fort, Maman. Paix à toi !"),
    'en': ('en-GB-SoniaNeural', "Mum, happy birthday! It's me, Esther. May the Eternal bless you and keep you, every day of your new year. Thank you for your prayers and for everything you do for us. I love you so much, Mum. Peace be with you!"),
    'pt': ('pt-PT-RaquelNeural', "Mamã, feliz aniversário! Sou eu, a Esther. Que o Eterno te abençoe e te guarde, cada dia do teu novo ano. Obrigada pelas tuas orações e por tudo o que fazes por nós. Amo-te muito, Mamã. Paz para ti!"),
}

FALLBACK = {'fr': 'fr-FR-DeniseNeural', 'en': 'en-US-JennyNeural', 'pt': 'pt-BR-FranciscaNeural'}


async def main():
    for lang, (voice, text) in TEXTS.items():
        out = f'../../public/audio/coffret-exemple-{lang}.mp3'
        for attempt in range(6):
            v = voice if attempt < 3 else FALLBACK[lang]
            try:
                await edge_tts.Communicate(text, v, rate='-6%').save(out)
                print(lang, v, 'ok')
                break
            except Exception as e:  # coupure du service : on réessaie
                print(lang, v, 'échec', e)
                await asyncio.sleep(5 * (attempt + 1))
        else:
            raise SystemExit(f'vocal {lang} impossible')

asyncio.run(main())
