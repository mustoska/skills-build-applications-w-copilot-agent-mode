import { Router } from 'express';
import { createActivity, createTeam, createUser, getIndividualLeaderboard, getLeaderboard, getUserProfile, listActivities, listTeams, listUsers, suggestWorkouts, updateTeamMembership, updateUserProfile } from '../services/octofitService.js';

export const apiRouter = Router();

function queryFilters(query: Record<string, unknown>) {
  const period = typeof query.period === 'string' ? query.period : undefined;
  const activityType = typeof query.activityType === 'string' ? query.activityType : undefined;
  if (period && !['all', 'week', 'month'].includes(period)) {
    throw Object.assign(new Error('Period must be all, week, or month'), { status: 400 });
  }
  if (activityType && !['running', 'walking', 'cycling', 'gym'].includes(activityType)) {
    throw Object.assign(new Error('Unsupported activity type filter'), { status: 400 });
  }
  return { period, activityType };
}

apiRouter.get('/activities', async (_request, response, next) => {
  try {
    const request = _request;
    const filters = queryFilters(request.query);
    const userId = typeof request.query.userId === 'string' ? request.query.userId : undefined;
    response.json({ activities: await listActivities({ ...filters, userId }) });
  } catch (error) { next(error); }
});
apiRouter.get('/users', async (_request, response, next) => {
  try { response.json({ users: await listUsers() }); } catch (error) { next(error); }
});
apiRouter.post('/users', async (request, response, next) => {
  try { response.status(201).json({ user: await createUser(request.body) }); } catch (error) { next(error); }
});
apiRouter.get('/users/:userId', async (request, response, next) => {
  try { response.json(await getUserProfile(request.params.userId)); } catch (error) { next(error); }
});
apiRouter.patch('/users/:userId', async (request, response, next) => {
  try { response.json({ user: await updateUserProfile(request.params.userId, request.body) }); } catch (error) { next(error); }
});
apiRouter.post('/activities', async (request, response, next) => {
  try { response.status(201).json({ activity: await createActivity(request.body) }); } catch (error) { next(error); }
});
apiRouter.get('/teams', async (_request, response, next) => {
  try { response.json({ teams: await listTeams() }); } catch (error) { next(error); }
});
apiRouter.post('/teams', async (request, response, next) => {
  try { response.status(201).json({ team: await createTeam(request.body) }); } catch (error) { next(error); }
});
apiRouter.post('/teams/:teamId/members', async (request, response, next) => {
  try { response.json({ team: await updateTeamMembership(request.params.teamId, request.body, true) }); } catch (error) { next(error); }
});
apiRouter.delete('/teams/:teamId/members', async (request, response, next) => {
  try { response.json({ team: await updateTeamMembership(request.params.teamId, request.body, false) }); } catch (error) { next(error); }
});
apiRouter.get('/leaderboard', async (_request, response, next) => {
  try { response.json({ leaderboard: await getLeaderboard(queryFilters(_request.query)) }); } catch (error) { next(error); }
});
apiRouter.get('/leaderboard/individual', async (request, response, next) => {
  try { response.json({ leaderboard: await getIndividualLeaderboard(queryFilters(request.query)) }); } catch (error) { next(error); }
});
apiRouter.get('/workouts/suggestions/:userEmail', async (request, response, next) => {
  try { response.json({ suggestions: await suggestWorkouts(request.params.userEmail) }); } catch (error) { next(error); }
});
