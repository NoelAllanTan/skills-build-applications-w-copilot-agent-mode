import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string };
type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<ActivityResponse>('/api/activities')
      .then(({ activities: result }) => { if (active) setActivities(result); })
      .catch(() => { if (active) setError('Unable to load activities. Please try again.'); });
    return () => { active = false; };
  }, []);

  return <section aria-labelledby="activities-heading">
    <h2 id="activities-heading">Activities</h2>
    <p>Track student activity minutes and points.</p>
    {activities === null && !error && <p role="status">Loading activities...</p>}
    {error && <p role="alert">{error}</p>}
    {activities?.length === 0 && <p>No activities yet.</p>}
    {activities && activities.length > 0 && <ul className="list-group">
      {activities.map((activity, index) => <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
        <strong>{activity.type}</strong>: {activity.minutes} minutes, {activity.points} points
      </li>)}
    </ul>}
  </section>;
}
