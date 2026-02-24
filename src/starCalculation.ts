// Define schedules
const NORMAL_INTERVALS_DAYS = [1, 3, 7, 14, 30, 90];
const IMPORTANT_INTERVALS_DAYS = [1, 3, 5, 7, 14, 30, 90]; 

export function calculateStars(
  lastReviewedAt: string | null,
  intervalIndex: number,
  lastRecallQuality: 'good' | 'partial' | 'poor' | null = null,
  important: boolean = false
): number {
  // 1. If never reviewed, it's brand new (5 stars)
  if (!lastReviewedAt) {
    return 5;
  }

  // 2. Determine which schedule to use
  const intervals = important ? IMPORTANT_INTERVALS_DAYS : NORMAL_INTERVALS_DAYS;
  
  // Safety check
  const safeIndex = Math.min(intervalIndex, intervals.length - 1);
  const currentIntervalDays = intervals[safeIndex];

  // 3. Calculate time passed
  const now = new Date();
  const lastReviewDate = new Date(lastReviewedAt);
  const diffMs = now.getTime() - lastReviewDate.getTime();
  const daysPassed = diffMs / (1000 * 60 * 60 * 24);

  // 4. Freshness Boost: If reviewed < 10 mins ago, show the result immediately
  if (daysPassed < 0.007 && lastRecallQuality) { 
     if (lastRecallQuality === 'good') return 5;
     if (lastRecallQuality === 'partial') return 4;
     if (lastRecallQuality === 'poor') return 3;
  }

  // 5. Calculate "Percentage of Interval Consumed"
  const percentageUsed = daysPassed / currentIntervalDays;

  if (percentageUsed < 0.6) return 5;  // 0-60% (Fresh)
  if (percentageUsed < 1.0) return 4;  // 60-100% (Fading)
  if (percentageUsed < 1.5) return 3;  // 100-150% (Due Now)
  if (percentageUsed < 2.5) return 2;  // 150-250% (Overdue)
  
  return 1; // >250% (Very Overdue)
}

export function renderStars(count: number) {
  return '⭐'.repeat(count) + '☆'.repeat(5 - count);
}