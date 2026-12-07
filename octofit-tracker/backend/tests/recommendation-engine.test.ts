import { describe, expect, it } from 'vitest';
import { buildWorkoutRecommendations, classifyActivityLevel } from '../src/services/recommendationEngine.js';

describe('workout recommendation engine', () => {
  it('classifies weekly activity consistently', () => {
    expect(classifyActivityLevel(0)).toBe('building');
    expect(classifyActivityLevel(59)).toBe('building');
    expect(classifyActivityLevel(60)).toBe('steady');
    expect(classifyActivityLevel(179)).toBe('steady');
    expect(classifyActivityLevel(180)).toBe('active');
    expect(() => classifyActivityLevel(-1)).toThrow(RangeError);
    expect(() => classifyActivityLevel(Number.NaN)).toThrow(RangeError);
  });

  it('prioritizes goal fit, then adjusts difficulty to activity level', () => {
    const workouts = [
      { title: 'Tempo Run', focus: 'endurance', minutes: 35, difficulty: 'hard' },
      { title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate' },
      { title: 'Easy Walk', focus: 'endurance', minutes: 20, difficulty: 'easy' },
      { title: 'Mobility Flow', focus: 'mobility', minutes: 20, difficulty: 'easy' },
    ];

    const building = buildWorkoutRecommendations(workouts, 'endurance', 'building', 'walking');
    const active = buildWorkoutRecommendations(workouts, 'endurance', 'active', 'running');
    expect(building[0].title).toBe('Easy Walk');
    expect(active[0].title).toBe('Tempo Run');
    expect(active[0].reason).toMatch(/active.*endurance.*running/i);
    expect(active.every((workout) => workout.activityLevel === 'active')).toBe(true);
    expect(buildWorkoutRecommendations([], 'endurance', 'building')).toEqual([]);
  });
});