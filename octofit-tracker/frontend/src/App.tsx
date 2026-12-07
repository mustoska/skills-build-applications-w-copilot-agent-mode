import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Activities from './components/Activities.js';
import Teams from './components/Teams.js';
import Leaderboard from './components/Leaderboard.js';
import Workouts from './components/Workouts.js';
import Dashboard from './components/Dashboard.js';
import UserProfile from './components/UserProfile.js';

export default function App() {
  const sections = [
    ['/dashboard', 'Dashboard'],
    ['/profile', 'Profile'],
    ['/activities', 'Activities'],
    ['/teams', 'Teams'],
    ['/leaderboard', 'Leaderboard'],
    ['/workouts', 'Workouts'],
  ];

  return <div className="container py-4">
    <header className="border-bottom mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 pb-3">
        <h1 className="h3 mb-0">OctoFit Tracker</h1>
        <span className="text-secondary">Mergington High School</span>
      </div>
      <nav aria-label="OctoFit sections" className="nav nav-tabs">
        {sections.map(([path, label]) => <NavLink key={path} to={path} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>{label}</NavLink>)}
      </nav>
    </header>
    <main><Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/profile" element={<UserProfile />} />
      <Route path="/activities" element={<Activities />} />
      <Route path="/teams" element={<Teams />} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      <Route path="/workouts" element={<Workouts />} />
    </Routes></main>
  </div>;
}
