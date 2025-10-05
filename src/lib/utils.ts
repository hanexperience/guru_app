// src/lib/utils.ts

/**
 * Calculates the median of an array of numbers.
 * @param numbers The array of numbers.
 * @returns The median value.
 */
export const calculateMedian = (numbers: number[]): number => {
    if (numbers.length === 0) return 0;
    
    // 1. Sort the array
    const sorted = [...numbers].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    
    // 2. Check if the length is odd or even
    if (sorted.length % 2 === 1) {
        // Odd length: return the middle element
        return sorted[middle];
    } else {
        // Even length: return the average of the two middle elements
        return (sorted[middle - 1] + sorted[middle]) / 2;
    }
};

export function predictNextDropDate(dateStrings: string[]): string {
  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getNextWednesday = (fromDate: Date): Date => {
    const dayOfWeek = fromDate.getDay(); // 0=Sun, 3=Wed
    const daysUntilWednesday = dayOfWeek <= 3 ? 3 - dayOfWeek : 10 - dayOfWeek;
    const nextWednesday = new Date(fromDate);
    // If the date is already a Wednesday, predict the following week to be safe
    const addDays = daysUntilWednesday === 0 ? 7 : daysUntilWednesday;
    nextWednesday.setDate(fromDate.getDate() + addDays);
    return nextWednesday;
  };

  // If there isn't enough history, just predict next Wednesday from today.
  if (dateStrings.length < 2) {
    return formatDate(getNextWednesday(new Date()));
  }

  // Sort dates from most recent to oldest
  const dates = dateStrings.map(d => new Date(d)).sort((a, b) => b.getTime() - a.getTime());

  // Calculate the average number of days between price changes
  const intervalsInDays: number[] = [];
  for (let i = 0; i < dates.length - 1; i++) {
    const diffTime = dates[i].getTime() - dates[i + 1].getTime();
    intervalsInDays.push(diffTime / (1000 * 60 * 60 * 24));
  }
  const avgInterval = intervalsInDays.reduce((sum, val) => sum + val, 0) / intervalsInDays.length;

  // Predict the next raw date by adding the average interval to the last known date
  const lastDate = dates[0];
  const predictedDateRaw = new Date(lastDate);
  predictedDateRaw.setDate(lastDate.getDate() + Math.round(avgInterval));

  // Find the closest Wednesday on or after that predicted date
  return formatDate(getNextWednesday(predictedDateRaw));
}