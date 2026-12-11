import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type WorkoutSuggestion = { _id?: string; title: string; focus: string; minutes: number; difficulty: string; reason: string };
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const userEmail = encodeURIComponent('mona@example.com');
    getJson<WorkoutResponse>(`/api/workouts/suggestions/${userEmail}`)
      .then(({ suggestions: result }) => { if (active) setSuggestions(result); })
      .catch(() => { if (active) setError('Unable to load workout suggestions. Please try again.'); });
    return () => { active = false; };
  }, []);

  return <section aria-labelledby="workouts-heading">
    <h2 id="workouts-heading">Workout suggestions</h2>
    <p>Recommended workouts based on your goals and recent activity.</p>
    {suggestions === null && !error && <p role="status">Loading workout suggestions...</p>}
    {error && <p role="alert">{error}</p>}
    {suggestions?.length === 0 && <p>No workout suggestions available.</p>}
    {suggestions && suggestions.length > 0 && <ul className="list-group">
      {suggestions.map((workout, index) => <li className="list-group-item" key={workout._id ?? `${workout.title}-${index}`}>
        <h3 className="h5">{workout.title}</h3>
        <p>{workout.focus} · {workout.minutes} minutes · {workout.difficulty}</p>
        <p>{workout.reason}</p>
      </li>)}
    </ul>}
  </section>;
}
