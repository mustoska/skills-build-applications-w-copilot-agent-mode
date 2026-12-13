import { Activity, Team, User, Workout } from '../models/index.js';
import { Types } from 'mongoose';
import { buildWorkoutRecommendations, classifyActivityLevel } from './recommendationEngine.js';

const activityTypes = ['run', 'running', 'walk', 'walking', 'cycle', 'cycling', 'strength', 'gym', 'yoga', 'stretch'];

function clientError(message: string, status = 400) {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function isObjectId(input: unknown): input is string {
  return typeof input === 'string' && /^[a-f\d]{24}$/i.test(input) && Types.ObjectId.isValid(input);
}

function periodStart(period?: string) {
  if (period === 'week') return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  if (period === 'month') return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return undefined;
}

function activityMatch(filters: { period?: string; activityType?: string }) {
  const match: Record<string, unknown> = {};
  const start = periodStart(filters.period);
  if (start) match.occurredAt = { $gte: start };
  if (filters.activityType) {
    const equivalents: Record<string, string[]> = {
      running: ['run', 'running'],
      walking: ['walk', 'walking'],
      cycling: ['cycle', 'cycling'],
      gym: ['strength', 'gym'],
    };
    match.type = { $in: equivalents[filters.activityType] ?? [filters.activityType] };
  }
  return match;
}

export async function listActivities(filters: { userId?: string; period?: string; activityType?: string } = {}) {
  const match = activityMatch(filters);
  if (filters.userId) {
    if (!isObjectId(filters.userId)) throw clientError('A valid userId is required');
    match.user = new Types.ObjectId(filters.userId);
  }
  return Activity.find(match).sort({ occurredAt: -1 }).limit(200).lean();
}

export async function listUsers() {
  const users = await User.find().select('name email role fitnessGoal').sort({ name: 1 }).lean();
  return users.map((user) => ({ ...user, role: user.role ?? 'student' }));
}

export async function getUserProfile(userId: string) {
  if (!isObjectId(userId)) throw clientError('A valid userId is required');
  const user = await User.findById(userId).lean();
  if (!user) throw clientError('User not found', 404);
  const profileUser = { ...user, role: user.role ?? 'student' };

  const [summary] = await Activity.aggregate([
    { $match: { user: new Types.ObjectId(userId) } },
    { $group: { _id: null, totalActivities: { $sum: 1 }, totalMinutes: { $sum: '$minutes' }, totalPoints: { $sum: '$points' } } },
  ]);
  const byType = await Activity.aggregate([
    { $match: { user: new Types.ObjectId(userId) } },
    { $group: { _id: '$type', count: { $sum: 1 }, minutes: { $sum: '$minutes' } } },
    { $sort: { minutes: -1 } },
  ]);
  const recentActivities = await Activity.find({ user: userId }).sort({ occurredAt: -1 }).limit(5).lean();

  return {
    user: profileUser,
    stats: { totalActivities: summary?.totalActivities ?? 0, totalMinutes: summary?.totalMinutes ?? 0, totalPoints: summary?.totalPoints ?? 0, byType },
    recentActivities,
  };
}

export async function createUser(input: unknown) {
  if (!isRecord(input)) throw clientError('User details are required');
  const { name, email, role = 'student', fitnessGoal, teamId } = input;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) throw clientError('Name must be between 2 and 80 characters');
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw clientError('A valid email is required');
  if (role !== 'student' && role !== 'gym_teacher') throw clientError('Role must be student or gym_teacher');
  if (typeof fitnessGoal !== 'string' || fitnessGoal.trim().length < 2 || fitnessGoal.trim().length > 100) throw clientError('Fitness goal must be between 2 and 100 characters');

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) throw clientError('A user with this email already exists', 409);

  let team: InstanceType<typeof Team> | null = null;
  if (teamId !== undefined) {
    if (!isObjectId(teamId)) throw clientError('A valid teamId is required');
    team = await Team.findById(teamId);
    if (!team) throw clientError('Team not found', 404);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    role,
    fitnessGoal: fitnessGoal.trim(),
    ...(team ? { team: team._id } : {}),
  });
  if (team) await Team.updateOne({ _id: team._id }, { $addToSet: { members: user._id } });
  return user;
}

export async function updateUserProfile(userId: string, input: unknown) {
  if (!isObjectId(userId)) throw clientError('A valid userId is required');
  if (!isRecord(input)) throw clientError('Profile details are required');
  const updates: Record<string, string> = {};
  if ('name' in input) {
    if (typeof input.name !== 'string' || input.name.trim().length < 2 || input.name.trim().length > 80) throw clientError('Name must be between 2 and 80 characters');
    updates.name = input.name.trim();
  }
  if ('fitnessGoal' in input) {
    if (typeof input.fitnessGoal !== 'string' || input.fitnessGoal.trim().length < 2 || input.fitnessGoal.trim().length > 100) throw clientError('Fitness goal must be between 2 and 100 characters');
    updates.fitnessGoal = input.fitnessGoal.trim();
  }
  if ('role' in input) throw clientError('Role cannot be changed through profile editing', 403);
  if (Object.keys(updates).length === 0) throw clientError('Provide a name or fitness goal to update');
  const user = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true }).lean();
  if (!user) throw clientError('User not found', 404);
  return user;
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw clientError('Activity details are required');
  const { userId, teamId, type, minutes, occurredAt, metrics } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) throw clientError('A valid userId and teamId are required');
  if (typeof type !== 'string' || !activityTypes.includes(type.trim().toLowerCase())) throw clientError('Choose a supported activity type');
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes <= 0) {
    throw clientError('Minutes must be a positive whole number');
  }
  const date = occurredAt === undefined ? new Date() : new Date(String(occurredAt));
  if (Number.isNaN(date.getTime())) throw clientError('A valid activity date is required');
  if (metrics !== undefined) {
    if (!isRecord(metrics) || Object.keys(metrics).some((key) => !['distanceKm', 'calories', 'repetitions'].includes(key))) {
      throw clientError('Unsupported performance metric');
    }
    for (const [key, value] of Object.entries(metrics)) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (key !== 'distanceKm' && !Number.isInteger(value))) {
        throw clientError(`${key} must be a valid non-negative metric`);
      }
    }
  }

  const [user, team] = await Promise.all([User.findById(userId).select('role').lean(), Team.findById(teamId).select('_id').lean()]);
  if (!user || !team) throw clientError('The referenced user or team does not exist', 404);
  if ((user.role ?? 'student') !== 'student') throw clientError('Only student profiles can record activities', 403);
  if (!await Team.exists({ _id: teamId, members: userId })) throw clientError('Students can only record activities for a team they have joined', 403);

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim().toLowerCase(),
    minutes,
    points: minutes,
    occurredAt: date,
    ...(isRecord(metrics) && Object.keys(metrics).length > 0 ? { metrics } : {}),
  });
}

export async function listTeams() {
  const teams = await Team.find().sort({ name: 1 }).lean();
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', activityCount: { $sum: 1 }, totalMinutes: { $sum: '$minutes' }, totalPoints: { $sum: '$points' } } },
  ]);
  const totalsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry]));
  return teams.map((team) => ({
    ...team,
    stats: totalsByTeam.get(team._id.toString()) ?? { activityCount: 0, totalMinutes: 0, totalPoints: 0 },
  }));
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw clientError('Team details are required');
  const { name, mascot, members = [], goal = '' } = input;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) throw clientError('Team name must be between 2 and 60 characters');
  if (typeof mascot !== 'string' || mascot.trim().length < 2 || mascot.trim().length > 60) throw clientError('Team mascot must be between 2 and 60 characters');
  if (typeof goal !== 'string' || goal.length > 160) throw clientError('Team goal must be 160 characters or fewer');
  if (!Array.isArray(members) || !members.every(isObjectId)) throw clientError('Members must contain valid user IDs');

  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== new Set(members).size) throw clientError('One or more team members do not exist', 404);
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), goal: goal.trim(), members });
}

export async function updateTeamMembership(teamId: string, input: unknown, join: boolean) {
  if (!isObjectId(teamId) || !isRecord(input) || !isObjectId(input.userId)) throw clientError('Valid team and user IDs are required');
  const user = await User.findById(input.userId).select('role').lean();
  const team = await Team.findById(teamId).select('_id').lean();
  if (!user || !team) throw clientError('The referenced user or team does not exist', 404);
  if ((user.role ?? 'student') !== 'student') throw clientError('Only students can join or leave fitness teams', 403);
  const update = join ? { $addToSet: { members: input.userId } } : { $pull: { members: input.userId } };
  return Team.findByIdAndUpdate(teamId, update, { new: true }).lean();
}

export async function getLeaderboard(filters: { period?: string; activityType?: string } = {}) {
  const match = activityMatch(filters);
  const totals = await Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
    ...(Object.keys(match).length ? [{ $match: match }] : []),
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map(({ _id }) => _id) } }).lean();
  const teamsById = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .filter(({ _id }) => teamsById.has(_id.toString()))
    .map(({ _id, totalPoints }, index) => ({
      teamName: teamsById.get(_id.toString()),
      totalPoints,
      rank: index + 1,
    }));
}

export async function getIndividualLeaderboard(filters: { period?: string; activityType?: string } = {}) {
  const totals = await Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
    { $match: activityMatch(filters) },
    { $group: { _id: '$user', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);
  const users = await User.find({ _id: { $in: totals.map(({ _id }) => _id) } }).select('name role').lean();
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));
  const rankedStudents = totals.filter(({ _id }) => (usersById.get(_id.toString())?.role ?? 'student') === 'student');
  return rankedStudents
    .map(({ _id, totalPoints }, index) => ({
      userId: _id.toString(),
      studentName: usersById.get(_id.toString())?.name,
      totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw clientError('User not found', 404);

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  const latestActivity = recentActivities[0];
  const weekStart = periodStart('week')!;
  const weeklyTotals = await Activity.aggregate([{ $match: { user: user._id, occurredAt: { $gte: weekStart } } }, { $group: { _id: null, minutes: { $sum: '$minutes' } } }]);
  const weeklyMinutes = weeklyTotals[0]?.minutes ?? 0;
  const activityLevel = classifyActivityLevel(weeklyMinutes);
  const activityFocus = latestActivity
    ? ({ run: 'endurance', running: 'endurance', cycle: 'endurance', cycling: 'endurance', walk: 'endurance', walking: 'endurance', strength: 'strength', gym: 'strength', yoga: 'mobility', stretch: 'mobility' } as Record<string, string>)[latestActivity.type.toLowerCase()]
    : undefined;
  const focus = user.fitnessGoal || activityFocus;
  const workouts = await Workout.find().lean();
  return buildWorkoutRecommendations(workouts, focus || activityFocus || 'general fitness', activityLevel, latestActivity?.type);
}

export { User };
