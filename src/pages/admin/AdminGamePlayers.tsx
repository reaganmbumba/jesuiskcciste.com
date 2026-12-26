import { useMemo, useState } from 'react';
import { Download, MessageCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Form';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Spinner';
import { listGameContacts, topScores, type GameId } from '@/features/games/scores';
import { DUEL_GAME } from '@/features/games/duel';
import { formatWhatsapp, whatsappLink } from '@/lib/whatsappNumber';
import { useAsync } from '@/hooks/useAsync';
import { downloadCsv } from '@/utils/csv';
import { formatDate } from '@/utils/format';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const key = (name: string, parish: string) => `${name.toLowerCase()}|${parish.toLowerCase()}`;

const GAMES: { id: GameId; label: string; file: string; ranked: boolean }[] = [
  { id: DUEL_GAME, label: 'Duel des paroisses', file: 'joueurs-duel-paroisses.csv', ranked: true },
  { id: 'aventure-messager', label: 'L’aventure du messager', file: 'joueurs-aventure-messager.csv', ranked: false },
  { id: 'face-a-face', label: 'Face-à-face en direct', file: 'joueurs-face-a-face.csv', ranked: false },
];

/** Joueurs des jeux avec leur numéro WhatsApp (jamais affiché en public). */
export default function AdminGamePlayers() {
  const [gameId, setGameId] = useState<GameId>(DUEL_GAME);
  const game = GAMES.find((g) => g.id === gameId) ?? GAMES[0];
  const list = useAsync(async () => {
    const [contacts, scores] = await Promise.all([listGameContacts(game.id), game.ranked ? topScores(game.id, 50).catch(() => []) : Promise.resolve([])]);
    const best = new Map(scores.map((s) => [key(s.playerName, s.parish), s.score]));
    return contacts.map((c) => ({ ...c, best: best.get(key(c.playerName, c.parish)) ?? 0 })).sort((a, b) => b.best - a.best);
  }, [game.id]);
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const s = plain(q.trim());
    const all = list.data ?? [];
    return s ? all.filter((r) => plain(`${r.playerName} ${r.parish} ${r.whatsapp}`).includes(s)) : all;
  }, [list.data, q]);

  if (list.error) {
    const missing = /game_contacts|schema cache|does not exist/i.test(String((list.error as { message?: string }).message ?? list.error));
    return missing
      ? <EmptyState title="Table pas encore installée" description="Collez le SQL « numéros WhatsApp des joueurs » dans Supabase pour voir les numéros des joueurs." />
      : <ErrorState error={list.error} onRetry={list.reload} />;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-night">Joueurs des jeux</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          {GAMES.map((g) => (
            <button key={g.id} type="button" onClick={() => setGameId(g.id)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${g.id === game.id ? 'bg-night text-white' : 'bg-night/[0.06] text-night hover:bg-night/10'}`}>{g.label}</button>
          ))}
        </div>
        <p className="text-sm text-ink/65">Nom, paroisse et numéro WhatsApp donnés avant de jouer. Ces numéros ne sont visibles que par l’administration.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un nom, une paroisse, un numéro" className="pl-9" aria-label="Chercher" />
        </label>
        <Button variant="outline" icon={<Download className="h-4 w-4" aria-hidden />} disabled={!rows.length}
          onClick={() => downloadCsv(game.file, rows.map((r) => ({ Nom: r.playerName, Paroisse: r.parish, WhatsApp: r.whatsapp, 'Meilleur score': r.best, 'Mis à jour': r.updatedAt })))}>
          Exporter (Excel)
        </Button>
      </div>
      <Card>
        <CardBody className="!p-0">
          {list.loading && !list.data ? (
            <div className="space-y-2 p-4"><Skeleton className="h-6" /><Skeleton className="h-6" /><Skeleton className="h-6" /></div>
          ) : rows.length === 0 ? (
            <p className="p-4 text-sm text-ink/60">Aucun joueur avec un numéro pour le moment.</p>
          ) : (
            <ul className="divide-y divide-night/[0.06]">
              {rows.map((r) => (
                <li key={key(r.playerName, r.parish)} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                  <span className="min-w-[10rem] flex-1"><b className="text-night">{r.playerName}</b><br /><span className="text-ink/60">{r.parish}</span></span>
                  <span className="tabular-nums text-ink/70">{r.best ? `${r.best} pts` : "—"}</span>
                  <a href={whatsappLink(r.whatsapp)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                    <MessageCircle className="h-4 w-4" aria-hidden /> {formatWhatsapp(r.whatsapp)}
                  </a>
                  <span className="w-full text-xs text-ink/45 sm:w-auto">{formatDate(r.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
      <p className="text-xs text-ink/55">{rows.length} joueur{rows.length > 1 ? 's' : ''}</p>
    </div>
  );
}
