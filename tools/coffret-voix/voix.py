"""Vocaux d'exemple du coffret de l'alliance (/coffret/exemple), voix edge-tts."""
import asyncio
import edge_tts

TEXTS = {
    'fr': ('fr-FR-VivienneMultilingualNeural', "Maman, joyeux anniversaire ! C'est moi, Esther. Que l'Éternel te bénisse et te garde, chaque jour de ta nouvelle année. Merci pour tes prières et pour tout ce que tu fais pour nous. Je t'aime très fort, Maman. Paix à toi !"),
    'en': ('en-GB-SoniaNeural', "Mum, happy birthday! It's me, Esther. May the Eternal bless you and keep you, every day of your new year. Thank you for your prayers and for everything you do for us. I love you so much, Mum. Peace be with you!"),
    'pt': ('pt-PT-RaquelNeural', "Mamã, feliz aniversário! Sou eu, a Esther. Que o Eterno te abençoe e te guarde, cada dia do teu novo ano. Obrigada pelas tuas orações e por tudo o que fazes por nós. Amo-te muito, Mamã. Paz para ti!"),
}

async def main():
    for lang, (voice, text) in TEXTS.items():
        await edge_tts.Communicate(text, voice, rate='-6%').save(f'../../public/audio/coffret-exemple-{lang}.mp3')

asyncio.run(main())
