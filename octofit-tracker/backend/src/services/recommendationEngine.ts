export type WorkoutOption = {
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
};

export type ActivityLevel = 'building' | 'steady' | 'active';

export function classifyActivityLevel(weeklyMinutes: number): ActivityLevel {
  if (!Number.isFinite(weeklyMinutes) || weeklyMinutes < 0) {
    throw new RangeError('Weekly activity minutes must be a non-negative finite number');
  }
  if (weeklyMinutes < 60) return 'building';
  if (weeklyMinutes < 180) return 'steady';
  return 'active';
}

export function buildWorkoutRecommendations<T extends WorkoutOption>(
  workouts: T[],
  focus: string,
  activityLevel: ActivityLevel,
  recentActivityType?: string,
) {
  const difficultyOrder: Record<ActivityLevel, string[]> = {
    building: ['easy', 'moderate', 'hard'],
    steady: ['moderate', 'easy', 'hard'],
    active: ['hard', 'moderate', 'easy'],
  };
  const levelDescription = activityLevel === 'active' ? 'An active' : activityLevel === 'steady' ? 'A steady' : 'A building';

  return workouts
    .map((workout) => ({
      workout,
      focusMatch: workout.focus.toLowerCase() === focus.toLowerCase(),
      difficultyRank: difficultyOrder[activityLevel].indexOf(workout.difficulty.toLowerCase()),
    }))
    .sort((left, right) => Number(right.focusMatch) - Number(left.focusMatch)
      || (left.difficultyRank < 0 ? 99 : left.difficultyRank) - (right.difficultyRank < 0 ? 99 : right.difficultyRank)
      || left.workout.title.localeCompare(right.workout.title))
    .slice(0, 3)
    .map(({ workout }) => ({
      ...workout,
      activityLevel,
      reason: workout.focus.toLowerCase() === focus.toLowerCase()
        ? `${levelDescription} activity level; this supports your ${focus} goal${recentActivityType ? ` and recent ${recentActivityType} activity` : ''}.`
        : `${levelDescription} activity level; this adds variety alongside your ${focus} focus.`,
    }));
}