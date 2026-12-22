export type TodayModule = 'brief' | 'calendar' | 'tasks' | 'ring' | 'workout' | 'pair' | 'weather';

const morning: TodayModule[] = ['brief', 'calendar', 'tasks', 'ring', 'workout', 'pair', 'weather'];
const afternoon: TodayModule[] = ['calendar', 'tasks', 'workout', 'pair', 'weather', 'ring', 'brief'];
const evening: TodayModule[] = ['brief', 'pair', 'workout', 'tasks', 'calendar', 'ring', 'weather'];

export function todayOrder(hour: number): TodayModule[] {
  if (hour >= 4 && hour < 12) return morning;
  if (hour >= 12 && hour < 18) return afternoon;
  return evening;
}
