import { useState, type FormEvent } from 'react';
import { patchJson, postJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type User = { _id: string; name: string; email: string; role: 'student' | 'gym_teacher'; fitnessGoal: string };
type ProfileData = {
  user: User;
  stats: { totalActivities: number; totalMinutes: number; totalPoints: number; byType: { _id: string; count: number; minutes: number }[] };
  recentActivities: { _id?: string; type: string; minutes: number; points: number; occurredAt: string }[];
};

function ProfileDetails({ userId }: { userId: string }) {
  const profile = useApiResource<ProfileData>(`/api/users/${userId}`);
  const [formError, setFormError] = useState('');
  const [message, setMessage] = useState('');

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setFormError('');
    setMessage('');
    try {
      await patchJson(`/api/users/${userId}`, {
        name: form.get('name'),
        fitnessGoal: form.get('fitnessGoal'),
      });
      setMessage('Profile updated.');
      profile.reload();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to update profile');
    }
  }

  const data = profile.data;
  return <>
    {profile.loading && <p role="status">Loading profile...</p>}
    {profile.error && <p role="alert">Unable to load profile: {profile.error}</p>}
    {data && <>
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Activities</p><p className="h4 mb-0">{data.stats.totalActivities}</p></div></div>
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Active minutes</p><p className="h4 mb-0">{data.stats.totalMinutes}</p></div></div>
        <div className="col-6 col-lg-3"><div className="border rounded p-3 h-100"><p className="small text-secondary mb-1">Points</p><p className="h4 mb-0">{data.stats.totalPoints}</p></div></div>
      </div>
      <form className="row g-3 align-items-end border-bottom pb-4 mb-4" onSubmit={saveProfile}>
        <div className="col-md-4"><label className="form-label" htmlFor="profile-name">Name</label><input className="form-control" id="profile-name" name="name" defaultValue={data.user.name} minLength={2} maxLength={80} required /></div>
        <div className="col-md-4"><span className="form-label d-block">Role</span><p className="form-control-plaintext mb-0">{data.user.role === 'gym_teacher' ? 'Gym teacher' : 'Student'}</p></div>
        <div className="col-md-4"><label className="form-label" htmlFor="profile-goal">Fitness goal</label><input className="form-control" id="profile-goal" name="fitnessGoal" defaultValue={data.user.fitnessGoal} minLength={2} maxLength={100} required /></div>
        <div className="col-12 d-flex align-items-center gap-3"><button className="btn btn-primary" type="submit">Save profile</button>{message && <span className="text-success" role="status">{message}</span>}{formError && <span className="text-danger" role="alert">{formError}</span>}</div>
      </form>
      <h3 className="h5">Activity by type</h3>
      {data.stats.byType.length === 0 && <p>No activities recorded for this profile.</p>}
      {data.stats.byType.map((item) => <div className="d-flex justify-content-between border-bottom py-2" key={item._id}><span className="text-capitalize">{item._id}</span><span>{item.count} activities · {item.minutes} min</span></div>)}
      <h3 className="h5 mt-4">Recent activity</h3>
      {data.recentActivities.map((activity, index) => <div className="d-flex justify-content-between border-bottom py-2" key={activity._id ?? `${activity.type}-${index}`}><span className="text-capitalize">{activity.type} · {activity.minutes} min</span><span>{new Date(activity.occurredAt).toLocaleDateString()}</span></div>)}
    </>}
  </>;
}

export default function UserProfile() {
  const users = useApiResource<{ users: User[] }>('/api/users');
  const teams = useApiResource<{ teams: { _id: string; name: string }[] }>('/api/teams');
  const [selectedId, setSelectedId] = useState('');
  const [createError, setCreateError] = useState('');
  const [createMessage, setCreateMessage] = useState('');
  const userList = users.data?.users ?? [];
  const activeId = selectedId || userList[0]?._id || '';

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setCreateError('');
    setCreateMessage('');
    try {
      const teamId = formData.get('teamId');
      const response = await postJson<{ user: User }>('/api/users', {
        name: formData.get('name'),
        email: formData.get('email'),
        role: formData.get('role'),
        fitnessGoal: formData.get('fitnessGoal'),
        ...(teamId ? { teamId } : {}),
      });
      form.reset();
      setSelectedId(response.user._id);
      setCreateMessage('Profile created.');
      users.reload();
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create profile');
    }
  }

  return <section>
    <div className="mb-4"><h2 className="h4">User profile</h2><p className="text-secondary mb-0">Review and update a student or gym teacher profile.</p></div>
    <form className="row g-3 align-items-end border rounded p-3 mb-4" onSubmit={createProfile}>
      <div className="col-12"><h3 className="h5 mb-0">Create profile</h3></div>
      <div className="col-md-6"><label className="form-label" htmlFor="create-name">Name</label><input className="form-control" id="create-name" name="name" minLength={2} maxLength={80} required /></div>
      <div className="col-md-6"><label className="form-label" htmlFor="create-email">Email</label><input className="form-control" id="create-email" name="email" type="email" required /></div>
      <div className="col-md-4"><label className="form-label" htmlFor="create-role">Role</label><select className="form-select" id="create-role" name="role"><option value="student">Student</option><option value="gym_teacher">Gym teacher</option></select></div>
      <div className="col-md-4"><label className="form-label" htmlFor="create-goal">Fitness goal</label><input className="form-control" id="create-goal" name="fitnessGoal" minLength={2} maxLength={100} required /></div>
      <div className="col-md-4"><label className="form-label" htmlFor="create-team">Team</label><select className="form-select" id="create-team" name="teamId"><option value="">No team</option>{teams.data?.teams.map((team) => <option key={team._id} value={team._id}>{team.name}</option>)}</select></div>
      <div className="col-12 d-flex align-items-center gap-3"><button className="btn btn-primary" type="submit">Create profile</button>{createMessage && <span className="text-success" role="status">{createMessage}</span>}{createError && <span className="text-danger" role="alert">{createError}</span>}</div>
    </form>
    {users.loading && <p role="status">Loading profiles...</p>}
    {users.error && <p role="alert">Unable to load profiles: {users.error}</p>}
    {!users.loading && !users.error && userList.length === 0 && <p>No profiles are available.</p>}
    {userList.length > 0 && <>
      <div className="mb-4"><label className="form-label" htmlFor="profile-select">Profile</label><select className="form-select" id="profile-select" value={activeId} onChange={(event) => setSelectedId(event.target.value)}>{userList.map((user) => <option key={user._id} value={user._id}>{user.name} · {user.role === 'gym_teacher' ? 'Gym teacher' : 'Student'}</option>)}</select></div>
      <ProfileDetails key={activeId} userId={activeId} />
    </>}
  </section>;
}