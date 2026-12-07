import { useState, type FormEvent } from 'react';
import { postJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Activity = { _id?: string; type: string; minutes: number; points: number; occurredAt?: string; user: string; team: string; metrics?: { distanceKm?: number; calories?: number; repetitions?: number } };
type User = { _id: string; name: string; email: string; role: string };
type Team = { _id: string; name: string; members: string[] };

function localDateValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function formatActivityDate(value?: string) {
  if (!value) return 'N/A';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString(undefined, { timeZone: 'UTC' });
}

export default function Activities() {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [period, setPeriod] = useState('all');
  const [activityType, setActivityType] = useState('all');
  const params = new URLSearchParams();
  if (userFilter) params.set('userId', userFilter);
  if (period !== 'all') params.set('period', period);
  if (activityType !== 'all') params.set('activityType', activityType);
  const query = params.toString();
  const activities = useApiResource<{ activities: Activity[] }>(`/api/activities${query ? `?${query}` : ''}`);
  const users = useApiResource<{ users: User[] }>('/api/users');
  const teams = useApiResource<{ teams: Team[] }>('/api/teams');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');

  async function submitActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setFormError('');
    setMessage('');
    const form = new FormData(formElement);
    const metrics: Record<string, number> = {};
    for (const key of ['distanceKm', 'calories', 'repetitions']) {
      const value = form.get(key);
      if (typeof value === 'string' && value !== '') metrics[key] = Number(value);
    }
    try {
      await postJson('/api/activities', {
        userId: form.get('userId'),
        teamId: form.get('teamId'),
        type: form.get('type'),
        minutes: Number(form.get('minutes')),
        occurredAt: form.get('occurredAt'),
        metrics,
      });
      setMessage('Activity recorded.');
      formElement.reset();
      activities.reload();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to record activity');
    }
  }

  const studentList = (users.data?.users ?? []).filter((user) => user.role === 'student');
  const teamList = teams.data?.teams ?? [];
  const activeStudentId = selectedStudentId || studentList[0]?._id || '';
  const availableTeams = teamList.filter((team) => team.members?.includes(activeStudentId));
  const activeTeamId = availableTeams.some((team) => team._id === selectedTeamId) ? selectedTeamId : availableTeams[0]?._id ?? '';
  const namesById = new Map((users.data?.users ?? []).map((user) => [user._id, user.name]));
  const teamsById = new Map(teamList.map((team) => [team._id, team.name]));
  const activityList = activities.data?.activities ?? [];
  const totalMinutes = activityList.reduce((total, activity) => total + activity.minutes, 0);
  const totalPoints = activityList.reduce((total, activity) => total + activity.points, 0);

  return <section>
    <div className="mb-4"><h2 className="h4">Activities</h2><p className="text-secondary mb-0">Record student activity and review progress.</p></div>
    <form className="row g-3 align-items-end border-bottom pb-4 mb-4" onSubmit={submitActivity}>
      <div className="col-md-3"><label className="form-label" htmlFor="activity-user">Student</label><select className="form-select" id="activity-user" name="userId" required value={activeStudentId} onChange={(event) => { setSelectedStudentId(event.target.value); setSelectedTeamId(''); }}><option value="" disabled>Select student</option>{studentList.map((user) => <option key={user._id} value={user._id}>{user.name} ({user.email})</option>)}</select></div>
      <div className="col-md-3"><label className="form-label" htmlFor="activity-team">Team</label><select className="form-select" id="activity-team" name="teamId" required value={activeTeamId} onChange={(event) => setSelectedTeamId(event.target.value)}><option value="" disabled>{availableTeams.length ? 'Select team' : 'Student must join a team first'}</option>{availableTeams.map((team) => <option key={team._id} value={team._id}>{team.name}</option>)}</select></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-type">Activity</label><select className="form-select" id="activity-type" name="type"><option value="running" aria-label="Running">Jogging</option><option value="walking">Walking</option><option value="cycling">Cycling</option><option value="gym">Gym workout</option></select></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-minutes">Minutes</label><input className="form-control" id="activity-minutes" name="minutes" type="number" min="1" max="1440" defaultValue="30" required /></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-date">Date</label><input className="form-control" id="activity-date" name="occurredAt" type="date" defaultValue={localDateValue()} required /></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-distance">Distance (km)</label><input className="form-control" id="activity-distance" name="distanceKm" type="number" min="0" step="0.01" /></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-calories">Calories</label><input className="form-control" id="activity-calories" name="calories" type="number" min="0" step="1" /></div>
      <div className="col-sm-6 col-md-2"><label className="form-label" htmlFor="activity-repetitions">Repetitions</label><input className="form-control" id="activity-repetitions" name="repetitions" type="number" min="0" step="1" /></div>
      <div className="col-sm-6 col-md-3"><button className="btn btn-primary w-100" type="submit">Record activity</button></div>
      {formError && <p className="col-12 text-danger mb-0" role="alert">{formError}</p>}
      {message && <p className="col-12 text-success mb-0" role="status">{message}</p>}
    </form>
    <div className="row g-3 mb-4">
      <div className="col-sm-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Activities shown</p><p className="h4 mb-0">{activityList.length}</p></div></div>
      <div className="col-sm-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Minutes</p><p className="h4 mb-0">{totalMinutes}</p></div></div>
      <div className="col-sm-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Points</p><p className="h4 mb-0">{totalPoints}</p></div></div>
    </div>
    <div className="d-flex flex-wrap gap-3 align-items-end justify-content-between mb-3">
      <h3 className="h5 mb-0">Activity history</h3>
      <div className="d-flex flex-wrap gap-2">
        <div><label className="form-label small mb-1" htmlFor="filter-student">Student</label><select className="form-select form-select-sm" id="filter-student" value={userFilter} onChange={(event) => setUserFilter(event.target.value)}><option value="">All students</option>{studentList.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}</select></div>
        <div><label className="form-label small mb-1" htmlFor="filter-period">Period</label><select className="form-select form-select-sm" id="filter-period" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All time</option><option value="week">Last 7 days</option><option value="month">Last 30 days</option></select></div>
        <div><label className="form-label small mb-1" htmlFor="filter-activity">Activity</label><select className="form-select form-select-sm" id="filter-activity" value={activityType} onChange={(event) => setActivityType(event.target.value)}><option value="all">All types</option><option value="running" aria-label="Running">Jogging</option><option value="walking">Walking</option><option value="cycling">Cycling</option><option value="gym">Gym workout</option></select></div>
      </div>
    </div>
    {activities.loading && <p role="status">Loading activities...</p>}
    {activities.error && <p role="alert">Unable to load activities: {activities.error}</p>}
    {!activities.loading && !activities.error && activityList.length === 0 && <p>No activities have been recorded for these filters.</p>}
    {activityList.length > 0 ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th scope="col">Date</th><th scope="col">Student</th><th scope="col">Team</th><th scope="col">Activity</th><th scope="col">Minutes</th><th scope="col">Performance</th><th scope="col">Points</th></tr></thead><tbody>
      {activityList.map((activity, index) => <tr key={activity._id ?? `${activity.type}-${activity.occurredAt}-${index}`}><td>{formatActivityDate(activity.occurredAt)}</td><td>{namesById.get(activity.user) ?? 'Student'}</td><td>{teamsById.get(activity.team) ?? 'Team'}</td><td className="text-capitalize">{activity.type}</td><td>{activity.minutes}</td><td>{[
        activity.metrics?.distanceKm !== undefined && `${activity.metrics.distanceKm} km`,
        activity.metrics?.calories !== undefined && `${activity.metrics.calories} cal`,
        activity.metrics?.repetitions !== undefined && `${activity.metrics.repetitions} reps`,
      ].filter(Boolean).join(', ') || 'N/A'}</td><td>{activity.points}</td></tr>)}
    </tbody></table></div> : null}
  </section>;
}
