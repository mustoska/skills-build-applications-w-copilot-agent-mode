import { useState, type FormEvent } from 'react';
import { deleteJson, postJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Team = { _id?: string; name: string; mascot: string; goal?: string; members: string[]; stats?: { totalPoints: number; totalMinutes: number; activityCount: number } };
type User = { _id: string; name: string; role: string };

export default function Teams() {
  const teams = useApiResource<{ teams: Team[] }>('/api/teams');
  const users = useApiResource<{ users: User[] }>('/api/users');
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [busyTeamId, setBusyTeamId] = useState('');
  const studentList = (users.data?.users ?? []).filter((user) => user.role === 'student');
  const activeStudent = selectedStudent || studentList[0]?._id || '';
  const namesById = new Map((users.data?.users ?? []).map((user) => [user._id, user.name]));

  async function submitTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setFormError('');
    setMessage('');
    const form = new FormData(formElement);
    try {
      await postJson('/api/teams', { name: form.get('name'), mascot: form.get('mascot'), goal: form.get('goal') });
      setMessage('Team created.');
      formElement.reset();
      teams.reload();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to create team');
    }
  }

  async function changeMembership(teamId: string, isMember: boolean) {
    setFormError('');
    setMessage('');
    setBusyTeamId(teamId);
    try {
      const path = `/api/teams/${teamId}/members`;
      if (isMember) await deleteJson(path, { userId: activeStudent });
      else await postJson(path, { userId: activeStudent });
      setMessage(isMember ? 'You left the team.' : 'You joined the team.');
      teams.reload();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to update team membership');
    } finally {
      setBusyTeamId('');
    }
  }

  return <section>
    <div className="mb-4"><h2 className="h4">Fitness teams</h2><p className="text-secondary mb-0">Set a shared goal, build a team, and track progress together.</p></div>
    <div className="mb-4"><label className="form-label" htmlFor="team-student">Student</label><select className="form-select" id="team-student" value={activeStudent} onChange={(event) => setSelectedStudent(event.target.value)} disabled={studentList.length === 0}><option value="">Select student</option>{studentList.map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}</select></div>
    <form className="row g-3 align-items-end border-bottom pb-4 mb-4" onSubmit={submitTeam}>
      <div className="col-md-3"><label className="form-label" htmlFor="team-name">Team name</label><input className="form-control" id="team-name" name="name" maxLength={60} required /></div>
      <div className="col-md-3"><label className="form-label" htmlFor="team-mascot">Mascot</label><input className="form-control" id="team-mascot" name="mascot" maxLength={60} required /></div>
      <div className="col-md-4"><label className="form-label" htmlFor="team-goal">Collaborative goal</label><input className="form-control" id="team-goal" name="goal" maxLength={160} placeholder="e.g. 500 activity minutes this month" /></div>
      <div className="col-md-2"><button className="btn btn-primary w-100" type="submit">Create team</button></div>
      {message && <p className="col-12 text-success mb-0" role="status">{message}</p>}
    </form>
    <h3 className="h5">Teams</h3>
    {teams.loading && <p role="status">Loading teams...</p>}
    {teams.error && <p role="alert">Unable to load teams: {teams.error}</p>}
    {!teams.loading && !teams.error && teams.data?.teams.length === 0 && <p>No teams have been created.</p>}
    {formError && <p className="text-danger" role="alert">{formError}</p>}
    {teams.data?.teams.map((team, index) => {
      const teamId = team._id ?? '';
      const isMember = Boolean(activeStudent && team.members?.includes(activeStudent));
      return <article className="border-bottom py-3" key={teamId || `${team.name}-${index}`}>
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <h4 className="h5 mb-1">{team.name}</h4>
            <p className="small text-secondary mb-2">Mascot: {team.mascot}</p>
            {team.goal && <p className="mb-2"><strong>Shared goal:</strong> {team.goal}</p>}
            <p className="small mb-1"><strong>Members:</strong> {team.members?.length ? team.members.map((id) => namesById.get(id) ?? id).join(', ') : 'No members yet'}</p>
            <p className="small text-secondary mb-0">{team.stats?.activityCount ?? 0} activities · {team.stats?.totalMinutes ?? 0} minutes · {team.stats?.totalPoints ?? 0} points</p>
          </div>
          {teamId && activeStudent && <button className={`btn btn-sm ${isMember ? 'btn-outline-secondary' : 'btn-outline-primary'}`} type="button" disabled={busyTeamId === teamId} onClick={() => changeMembership(teamId, isMember)}>{busyTeamId === teamId ? 'Updating...' : isMember ? 'Leave team' : 'Join team'}</button>}
        </div>
      </article>;
    })}
  </section>;
}
