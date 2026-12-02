import { useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Button } from '@mui/material';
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
        <>
          <div className="page-container page-container--wide">
            <Button
              size="small"
              startIcon={<ArrowBackIcon fontSize="small" />}
              onClick={() => setSubView('split')}
              className="wtrack-split-hub__back-btn"
            >
              Back to Split
            </Button>
          </div>
          <ExerciseLibraryPage database={database} />
        </>
      )}
    </div>
  );
}
