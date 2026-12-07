import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('OctoFit application features', () => {
  it('updates profiles and returns activity statistics', async () => {
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona', members: [user._id] });
    await Activity.create({ user: user._id, team: team._id, type: 'running', minutes: 25, points: 25, occurredAt: new Date() });

    const profile = await request(app).get(`/api/users/${user._id}`);
    expect(profile.status).toBe(200);
    expect(profile.body.user.role).toBe('student');
    expect(profile.body.stats).toMatchObject({ totalActivities: 1, totalMinutes: 25, totalPoints: 25 });

    const updated = await request(app).patch(`/api/users/${user._id}`).send({ name: 'Mona Lee', fitnessGoal: 'strength' });
    expect(updated.status).toBe(200);
    expect(updated.body.user).toMatchObject({ name: 'Mona Lee', fitnessGoal: 'strength', role: 'student' });
    const attemptedPromotion = await request(app).patch(`/api/users/${user._id}`).send({ role: 'gym_teacher' });
    expect(attemptedPromotion.status).toBe(403);
    const invalid = await request(app).patch(`/api/users/${user._id}`).send({ name: ' ' });
    expect(invalid.status).toBe(400);
  });

  it('records metrics, enforces student team actions, and filters rankings', async () => {
    const student = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const teacher = await User.create({ name: 'Coach', email: 'coach@example.com', fitnessGoal: 'general fitness', role: 'gym_teacher' });
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona', goal: '100 minutes', members: [] });

    const nonMemberActivity = await request(app).post('/api/activities').send({ userId: student._id.toString(), teamId: team._id.toString(), type: 'running', minutes: 20 });
    expect(nonMemberActivity.status).toBe(403);
    const joined = await request(app).post(`/api/teams/${team._id}/members`).send({ userId: student._id.toString() });
    expect(joined.status).toBe(200);
    const duplicateJoin = await request(app).post(`/api/teams/${team._id}/members`).send({ userId: student._id.toString() });
    expect(duplicateJoin.body.team.members).toHaveLength(1);
    const teacherJoin = await request(app).post(`/api/teams/${team._id}/members`).send({ userId: teacher._id.toString() });
    expect(teacherJoin.status).toBe(403);
    const teacherActivity = await request(app).post('/api/activities').send({ userId: teacher._id.toString(), teamId: team._id.toString(), type: 'running', minutes: 20 });
    expect(teacherActivity.status).toBe(403);

    for (const invalidInput of [
      { type: 'swimming', minutes: 20 },
      { type: 'running', minutes: 0 },
      { type: 'gym', minutes: 20, occurredAt: 'not-a-date' },
      { type: 'gym', minutes: 20, metrics: { calories: -1 } },
      { type: 'gym', minutes: 20, metrics: { unsupported: 1 } },
    ]) {
      const response = await request(app).post('/api/activities').send({ userId: student._id.toString(), teamId: team._id.toString(), ...invalidInput });
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.status).toBeLessThan(500);
    }
    expect(await Activity.countDocuments()).toBe(0);

    const occurredAt = new Date().toISOString();
    const created = await request(app).post('/api/activities').send({
      userId: student._id.toString(),
      teamId: team._id.toString(),
      type: 'running',
      minutes: 30,
      occurredAt,
      metrics: { distanceKm: 4.2, calories: 220 },
    });
    expect(created.status).toBe(201);
    expect(created.body.activity).toMatchObject({ type: 'running', minutes: 30, metrics: { distanceKm: 4.2, calories: 220 } });
    expect(Date.parse(created.body.activity.occurredAt)).toBe(Date.parse(occurredAt));
    await Activity.create({ user: student._id, team: team._id, type: 'running', minutes: 100, points: 100, occurredAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000) });

    const studentRanking = await request(app).get('/api/leaderboard/individual?period=week&activityType=running');
    expect(studentRanking.body.leaderboard).toEqual([{ userId: student._id.toString(), studentName: 'Mona', totalPoints: 30, rank: 1 }]);
    const teamRanking = await request(app).get('/api/leaderboard?period=week&activityType=running');
    expect(teamRanking.body.leaderboard).toEqual([{ teamName: 'Octocats', totalPoints: 30, rank: 1 }]);
    const allTimeRanking = await request(app).get('/api/leaderboard?period=all&activityType=running');
    expect(allTimeRanking.body.leaderboard[0].totalPoints).toBe(130);
    const invalidFilter = await request(app).get('/api/leaderboard?period=year');
    expect(invalidFilter.status).toBe(400);
    const filteredActivities = await request(app).get(`/api/activities?userId=${student._id}&activityType=running`);
    expect(filteredActivities.body.activities).toHaveLength(2);

    const left = await request(app).delete(`/api/teams/${team._id}/members`).send({ userId: student._id.toString() });
    expect(left.status).toBe(200);
    expect(left.body.team.members).toHaveLength(0);
  });

  it('returns stable empty collections and zero profile statistics', async () => {
    expect((await request(app).get('/api/leaderboard')).body.leaderboard).toEqual([]);
    expect((await request(app).get('/api/leaderboard/individual')).body.leaderboard).toEqual([]);
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const profile = await request(app).get(`/api/users/${user._id}`);
    expect(profile.body.stats).toMatchObject({ totalActivities: 0, totalMinutes: 0, totalPoints: 0, byType: [] });
    expect(profile.body.recentActivities).toEqual([]);
  });
});