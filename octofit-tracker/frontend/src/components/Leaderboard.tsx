import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<LeaderboardResponse>('/api/leaderboard')
      .then(({ leaderboard }) => { if (active) setEntries(leaderboard); })
      .catch(() => { if (active) setError('Unable to load the leaderboard. Please try again.'); });
    return () => { active = false; };
  }, []);

  return <section aria-labelledby="leaderboard-heading">
    <h2 id="leaderboard-heading">Leaderboard</h2>
    <p>Compare team point totals.</p>
    {entries === null && !error && <p role="status">Loading leaderboard...</p>}
    {error && <p role="alert">{error}</p>}
    {entries?.length === 0 && <p>No leaderboard scores yet.</p>}
    {entries && entries.length > 0 && <ol className="list-group list-group-numbered">
      {entries.map((entry) => <li className="list-group-item" key={entry.rank}>
        <strong>{entry.teamName}</strong> — {entry.totalPoints} points (rank {entry.rank})
      </li>)}
    </ol>}
  </section>;
}
