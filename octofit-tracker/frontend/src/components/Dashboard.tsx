import { useApiResource } from '../api/useApiResource.js';

type User = { _id: string; name: string; role: string; fitnessGoal: string };
type Activity = { _id?: string; user: string; type: string; minutes: number; points: number; occurredAt: string };
type Team = { _id: string; name: string; members: string[]; stats?: { totalPoints: number; totalMinutes: number; activityCount: number } };

export default function Dashboard() {
  const users = useApiResource<{ users: User[] }>('/api/users');
  const activities = useApiResource<{ activities: Activity[] }>('/api/activities');
  const teams = useApiResource<{ teams: Team[] }>('/api/teams');
  const userNames = new Map((users.data?.users ?? []).map((user) => [user._id, user.name]));
  const activityList = activities.data?.activities ?? [];
  const teamList = teams.data?.teams ?? [];
  const totalMinutes = activityList.reduce((total, activity) => total + activity.minutes, 0);
  const totalPoints = activityList.reduce((total, activity) => total + activity.points, 0);
  const loading = users.loading || activities.loading || teams.loading;
  const error = users.error || activities.error || teams.error;

  return <section>
    <div className="mb-4"><h2 className="h4">Dashboard</h2><p className="text-secondary mb-0">School fitness activity at a glance.</p></div>
    {loading && <p role="status">Loading dashboard...</p>}
    {error && <p role="alert">Unable to load dashboard: {error}</p>}
    {!loading && !error && <>
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Students</p><p className="h3 mb-0">{users.data?.users.filter((user) => user.role === 'student').length ?? 0}</p></div></div>
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Activities</p><p className="h3 mb-0">{activityList.length}</p></div></div>
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Minutes logged</p><p className="h3 mb-0">{totalMinutes}</p></div></div>
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Points earned</p><p className="h3 mb-0">{totalPoints}</p></div></div>
      </div>
      <div className="row g-4">
        <div className="col-lg-7">
          <h3 className="h5">Recent activity</h3>
          {activityList.length === 0 && <p>No activity recorded yet.</p>}
          {activityList.length > 0 && <div className="table-responsive"><table className="table align-middle"><thead><tr><th scope="col">Student</th><th scope="col">Activity</th><th scope="col">Minutes</th><th scope="col">Date</th></tr></thead><tbody>
            {activityList.slice(0, 6).map((activity, index) => <tr key={activity._id ?? `${activity.type}-${activity.occurredAt}-${index}`}><th scope="row">{userNames.get(activity.user) ?? 'Student'}</th><td className="text-capitalize">{activity.type}</td><td>{activity.minutes}</td><td>{new Date(activity.occurredAt).toLocaleDateString()}</td></tr>)}
          </tbody></table></div>}
        </div>
        <div className="col-lg-5">
          <h3 className="h5">Team progress</h3>
          {teamList.length === 0 && <p>No teams created yet.</p>}
          {teamList.map((team) => <div className="d-flex justify-content-between gap-3 border-bottom py-2" key={team._id}><div><strong>{team.name}</strong><div className="small text-secondary">{team.members.length} members · {team.stats?.activityCount ?? 0} activities</div></div><div className="text-end"><strong>{team.stats?.totalPoints ?? 0}</strong><div className="small text-secondary">points</div></div></div>)}
        </div>
      </div>
    </>}
  </section>;
}