import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

type Input = Record<string, unknown>;

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}

function isObject(value: unknown): value is Input {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isObject(input)) badRequest('Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) badRequest('Valid userId and teamId are required');
  if (typeof type !== 'string' || type.trim().length === 0) badRequest('Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    badRequest('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user || !team) throw Object.assign(new Error('User or team not found'), { status: 404 });

  return Activity.create({
    user: new mongoose.Types.ObjectId(userId),
    team: new mongoose.Types.ObjectId(teamId),
    type: type.trim(),
    minutes,
    points: Math.max(1, Math.round(minutes)),
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isObject(input)) badRequest('Team details are required');
  const { name, mascot } = input;
  const members = input.members === undefined ? [] : input.members;
  if (typeof name !== 'string' || name.trim().length === 0) badRequest('Team name is required');
  if (typeof mascot !== 'string' || mascot.trim().length === 0) badRequest('Team mascot is required');
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    badRequest('Members must be an array of valid user IDs');
  }
  const uniqueMemberIds = [...new Set(members.map((id) => id.toLowerCase()))];
  if (uniqueMemberIds.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: uniqueMemberIds } });
    if (existingMembers !== uniqueMemberIds.length) throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: uniqueMemberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map(({ _id, name }) => ({ teamName: name, totalPoints: pointsByTeam.get(_id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const email = userEmail.trim().toLowerCase();
  const user = await User.findOne({ email }).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean();
  const recentFocus = recentActivities.map(({ type }) => {
    const normalized = type.toLowerCase();
    if (normalized.includes('strength')) return 'strength';
    if (normalized.includes('run') || normalized.includes('cycle') || normalized.includes('cardio')) return 'endurance';
    return normalized;
  });
  const preferredFocus = [user.fitnessGoal.toLowerCase(), ...recentFocus];
  const workouts = await Workout.find().lean();
  return workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const matchIndex = preferredFocus.indexOf(focus);
      const reason = matchIndex === 0
        ? `Supports your ${user.fitnessGoal} fitness goal`
        : matchIndex > 0
          ? `Builds on your recent ${recentActivities[matchIndex - 1]?.type} activity`
          : `A balanced workout to support your ${user.fitnessGoal} goal`;
      return { ...workout, reason, matchIndex: matchIndex < 0 ? Number.MAX_SAFE_INTEGER : matchIndex };
    })
    .sort((left, right) => left.matchIndex - right.matchIndex || left.title.localeCompare(right.title))
    .map(({ matchIndex: _matchIndex, ...suggestion }) => suggestion);
}

export { User };
