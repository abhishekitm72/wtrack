import { useState } from 'react';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import { Button, Tab, Tabs } from '@mui/material';
import { ExerciseLibraryPage } from '../../../exercises/pages/ExerciseLibraryPage/ExerciseLibraryPage.tsx';
import { SplitPage } from '../SplitPage/SplitPage.tsx';
import type { SplitHubPageProps, SplitSubView } from './SplitHubPage.ts';
import './SplitHubPage.css';

export function SplitHubPage({
  database,
  todayDateKey,
  initialView = 'split',
}: SplitHubPageProps) {
  const [subView, setSubView] = useState<SplitSubView>(initialView);

  return (
    <div className="wtrack-split-hub">
      <div className="page-container page-container--wide">
        <div className="wtrack-split-hub__subnav">
          <Tabs
            value={subView}
            onChange={(_event, next: SplitSubView) => setSubView(next)}
            aria-label="Split section navigation"
          >
            <Tab
              value="split"
              label="Split Cycle"
              icon={<CalendarMonthIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              value="exercises"
              label="Exercise Library"
              icon={<FitnessCenterIcon fontSize="small" />}
              iconPosition="start"
            />
          </Tabs>
        </div>
      </div>

      {subView === 'split' ? (
        <>
          <SplitPage database={database} todayDateKey={todayDateKey} />
          <Button
            startIcon={<FitnessCenterIcon fontSize="small" />}
            onClick={() => setSubView('exercises')}
            className="wtrack-split-hub__floating-library"
            aria-label="Open Exercise Library"
          >
            Library
          </Button>
        </>
      ) : (
        <ExerciseLibraryPage database={database} />
      )}
    </div>
  );
}
