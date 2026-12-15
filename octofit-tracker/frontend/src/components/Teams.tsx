import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  name: string;
  members: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then(({ teams }) => {
        if (active) setTeams(teams);
      })
      .catch(() => {
        if (active) setError('Unable to load teams.');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        {error && <p role="alert">{error}</p>}
        {!error && teams === null && <p role="status">Loading teams...</p>}
        {!error && teams?.length === 0 && <p>No teams available.</p>}
        {!error && teams && teams.length > 0 && (
          <ul>
            {teams.map((team, index) => (
              <li key={`${team.name}-${index}`}>
                {team.name}: {team.members.join(', ')}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
