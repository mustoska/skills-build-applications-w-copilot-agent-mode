import { useState } from 'react';
import { useApiResource } from '../api/useApiResource.js';

type Entry = { teamName?: string; studentName?: string; userId?: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [ranking, setRanking] = useState('teams');
  const [period, setPeriod] = useState('all');
  const [activityType, setActivityType] = useState('all');
  const params = new URLSearchParams();
  if (period !== 'all') params.set('period', period);
  if (activityType !== 'all') params.set('activityType', activityType);
  const suffix = params.toString() ? `?${params}` : '';
  const path = `/api/leaderboard${ranking === 'students' ? '/individual' : ''}${suffix}`;
  const leaderboard = useApiResource<{ leaderboard: Entry[] }>(path);

  return <section>
    <div className="mb-4"><h2 className="h4">Leaderboard</h2><p className="text-secondary mb-0">Rankings use activity points and can be filtered by period and type.</p></div>
    <div className="d-flex flex-wrap gap-3 align-items-end mb-4">
      <div><label className="form-label" htmlFor="ranking-type">Rank</label><select className="form-select" id="ranking-type" value={ranking} onChange={(event) => setRanking(event.target.value)}><option value="teams">Teams</option><option value="students">Students</option></select></div>
      <div><label className="form-label" htmlFor="ranking-period">Period</label><select className="form-select" id="ranking-period" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All time</option><option value="week">Last 7 days</option><option value="month">Last 30 days</option></select></div>
      <div><label className="form-label" htmlFor="ranking-activity">Activity</label><select className="form-select" id="ranking-activity" value={activityType} onChange={(event) => setActivityType(event.target.value)}><option value="all">All activities</option><option value="running">Running</option><option value="walking">Walking</option><option value="cycling">Cycling</option><option value="gym">Gym workout</option></select></div>
    </div>
    {leaderboard.loading && <p role="status">Loading leaderboard...</p>}
    {leaderboard.error && <p role="alert">Unable to load leaderboard: {leaderboard.error}</p>}
    {!leaderboard.loading && !leaderboard.error && leaderboard.data?.leaderboard.length === 0 && <p>No leaderboard scores yet.</p>}
    {leaderboard.data?.leaderboard.length ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th scope="col">Rank</th><th scope="col">{ranking === 'teams' ? 'Team' : 'Student'}</th><th scope="col">Points</th></tr></thead><tbody>
      {leaderboard.data.leaderboard.map((entry) => <tr key={entry.userId ?? entry.rank}><th scope="row">{entry.rank}</th><td>{entry.teamName ?? entry.studentName}</td><td>{entry.totalPoints}</td></tr>)}
    </tbody></table></div> : null}
  </section>;
}
