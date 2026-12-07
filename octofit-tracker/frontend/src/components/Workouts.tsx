import { useState, type FormEvent } from 'react';
import { useApiResource } from '../api/useApiResource.js';

type Workout = { title: string; focus: string; minutes: number; difficulty: string; activityLevel?: string; reason: string };

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [requestedEmail, setRequestedEmail] = useState('mona@example.com');
  const suggestions = useApiResource<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent(requestedEmail)}`);

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestedEmail(email.trim());
  }

  return <section>
    <div className="mb-4"><h2 className="h4">Workout suggestions</h2><p className="text-secondary mb-0">Recommendations based on a student's goal and recent activity.</p></div>
    <form className="row g-3 align-items-end border-bottom pb-4 mb-4" onSubmit={submitEmail}>
      <div className="col-md-8"><label className="form-label" htmlFor="student-email">Student email</label><input className="form-control" id="student-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
      <div className="col-md-4"><button className="btn btn-primary" type="submit">Find suggestions</button></div>
    </form>
    {suggestions.loading && <p role="status">Loading workout suggestions...</p>}
    {suggestions.error && <p role="alert">Unable to load workout suggestions: {suggestions.error}</p>}
    {!suggestions.loading && !suggestions.error && suggestions.data?.suggestions.length === 0 && <p>No workout suggestions are available.</p>}
    {suggestions.data?.suggestions.length ? <div className="table-responsive"><table className="table align-middle"><thead><tr><th scope="col">Workout</th><th scope="col">Focus</th><th scope="col">Duration</th><th scope="col">Difficulty</th><th scope="col">Activity level</th><th scope="col">Why this fits</th></tr></thead><tbody>
      {suggestions.data.suggestions.map((workout, index) => <tr key={`${workout.title}-${index}`}><th scope="row">{workout.title}</th><td className="text-capitalize">{workout.focus}</td><td>{workout.minutes} min</td><td className="text-capitalize">{workout.difficulty}</td><td className="text-capitalize">{workout.activityLevel ?? 'steady'}</td><td>{workout.reason}</td></tr>)}
    </tbody></table></div> : null}
  </section>;
}
