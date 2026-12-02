export interface CycleStartDateCardProps {
  cycleStartDate: string | null;
  cycleLength: number;
  todayDateKey: string;
  onChangeCycleStartDate: (nextDateKey: string) => Promise<void>;
}

export function getCycleSummaryText(cycleLength: number): string {
  if (cycleLength <= 0) {
    return 'Configure your split to activate cycle scheduling';
  }
  return `${cycleLength}-day repeating cycle`;
}
