import { useState } from 'react';
import { ExerciseLibraryPage } from '../../../exercises/pages/ExerciseLibraryPage/ExerciseLibraryPage.tsx';
import { SplitPage } from '../SplitPage/SplitPage.tsx';
import type { SplitHubPageProps, SplitSubView } from './SplitHubPage.ts';
import './SplitHubPage.css';

export function SplitHubPage({
  database,
  todayDateKey,
  initialView = 'split',
  onNavigateToGoals,
}: SplitHubPageProps) {
  const [subView, setSubView] = useState<SplitSubView>(initialView);

  return (
    <div className="wtrack-split-hub">
      {subView === 'split' ? (
        <SplitPage
          database={database}
          todayDateKey={todayDateKey}
          onOpenExerciseLibrary={() => setSubView('exercises')}
          onNavigateToGoals={onNavigateToGoals}
        />
      ) : (
        <ExerciseLibraryPage
          database={database}
          onBack={() => setSubView('split')}
        />
      )}
    </div>
  );
}
