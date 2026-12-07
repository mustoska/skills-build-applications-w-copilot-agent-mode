import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Activity, Team, User, Workout } from '../models/index.js';

// Seed stable demo records without clearing data owned by the application.
async function upsertDemoUser(name: string, email: string, teamId: InstanceType<typeof Team>['_id'], fitnessGoal: string, role: 'student' | 'gym_teacher' = 'student') {
  const previousUser = await User.findOne({ email }).select('_id team');
  if (previousUser?.team && previousUser.team.toString() !== teamId.toString()) {
    await Team.updateOne({ _id: previousUser.team }, { $pull: { members: previousUser._id } });
  }
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { name, email, team: teamId, fitnessGoal, role } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  await Team.updateOne({ _id: teamId }, { $addToSet: { members: user._id } });
  return user;
}

export async function seed() {
  await connectDatabase();
  try {
    const octocats = await Team.findOneAndUpdate(
      { name: 'Octocats' },
      { $set: { name: 'Octocats', mascot: 'Mona' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const robocats = await Team.findOneAndUpdate(
      { name: 'Robocats' },
      { $set: { name: 'Robocats', mascot: 'Hubot' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const fitocats = await Team.findOneAndUpdate(
      { name: 'Fitocats' },
      { $set: { name: 'Fitocats', mascot: 'Ada' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const starcats = await Team.findOneAndUpdate(
      { name: 'Starcats' },
      { $set: { name: 'Starcats', mascot: 'Octavia' } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    const mona = await upsertDemoUser('Mona', 'mona@example.com', octocats._id, 'endurance');
    const hubot = await upsertDemoUser('Hubot', 'hubot@example.com', robocats._id, 'strength');
    const ada = await upsertDemoUser('Ada', 'ada@example.com', fitocats._id, 'mobility');
    await upsertDemoUser('Coach Rivera', 'coach@example.com', starcats._id, 'general fitness', 'gym_teacher');

    const monaRunAt = new Date('2026-01-10T12:00:00.000Z');
    const hubotCycleAt = new Date('2026-01-11T12:00:00.000Z');
    await Activity.updateOne(
      { user: mona._id, team: octocats._id, type: 'run', occurredAt: monaRunAt },
      { $set: { user: mona._id, team: octocats._id, type: 'run', minutes: 40, points: 40, occurredAt: monaRunAt } },
      { upsert: true },
    );
    await Activity.updateOne(
      { user: hubot._id, team: robocats._id, type: 'cycle', occurredAt: hubotCycleAt },
      { $set: { user: hubot._id, team: robocats._id, type: 'cycle', minutes: 25, points: 25, occurredAt: hubotCycleAt } },
      { upsert: true },
    );
    const adaStretchAt = new Date('2026-01-12T12:00:00.000Z');
    await Activity.updateOne(
      { user: ada._id, team: fitocats._id, type: 'yoga', occurredAt: adaStretchAt },
      { $set: { user: ada._id, team: fitocats._id, type: 'yoga', minutes: 20, points: 20, occurredAt: adaStretchAt } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Intervals' },
      { $set: { title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate' } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Strength Circuit' },
      { $set: { title: 'Strength Circuit', focus: 'strength', minutes: 30, difficulty: 'moderate' } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Mobility Flow' },
      { $set: { title: 'Mobility Flow', focus: 'mobility', minutes: 20, difficulty: 'easy' } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Easy Endurance Walk' },
      { $set: { title: 'Easy Endurance Walk', focus: 'endurance', minutes: 20, difficulty: 'easy' } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Tempo Run' },
      { $set: { title: 'Tempo Run', focus: 'endurance', minutes: 35, difficulty: 'hard' } },
      { upsert: true },
    );
    await Workout.updateOne(
      { title: 'Power Circuit' },
      { $set: { title: 'Power Circuit', focus: 'strength', minutes: 35, difficulty: 'hard' } },
      { upsert: true },
    );
  } finally {
    await disconnectDatabase();
  }
}

if (process.argv[1]?.endsWith('seed.ts')) {
  await seed();
}
