import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { _id?: string; name: string; mascot: string; members: unknown[] };
type TeamsResponse = { teams: Team[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<TeamsResponse>('/api/teams')
      .then(({ teams: result }) => { if (active) setTeams(result); })
      .catch(() => { if (active) setError('Unable to load teams. Please try again.'); });
    return () => { active = false; };
  }, []);

  return <section aria-labelledby="teams-heading">
    <h2 id="teams-heading">Teams</h2>
    <p>Manage teams and members.</p>
    {teams === null && !error && <p role="status">Loading teams...</p>}
    {error && <p role="alert">{error}</p>}
    {teams?.length === 0 && <p>No teams yet.</p>}
    {teams && teams.length > 0 && <ul className="list-group">
      {teams.map((team, index) => <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
        <strong>{team.name}</strong> — {team.mascot}; {team.members.length} members
      </li>)}
    </ul>}
  </section>;
}
