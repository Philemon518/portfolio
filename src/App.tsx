import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { isDesktopEnvironment } from './lib/desktopGate';
import { useMediaQuery } from './lib/useReducedMotion';
import { ExperienceLoading } from './ui/ExperienceLoading';
import ScrollPortfolio from './ui/ScrollPortfolio';

const DesktopGarageApp = lazy(() => import('./ui/DesktopGarageApp'));

function App() {
  const desktopLayout = useMediaQuery('(min-width: 761px) and (any-hover: hover) and (any-pointer: fine)');
  const garageAvailable = desktopLayout && isDesktopEnvironment();
  const [garageOpen, setGarageOpen] = useState(false);
  const returnDistance = useRef<number | null>(null);

  useEffect(() => {
    if (!garageAvailable) setGarageOpen(false);
  }, [garageAvailable]);

  if (garageAvailable && garageOpen) {
    return (
      <Suspense fallback={<ExperienceLoading />}>
        <DesktopGarageApp onReturnToPortfolio={() => setGarageOpen(false)} />
      </Suspense>
    );
  }

  function enterGarage() {
    returnDistance.current = Math.max(0, document.documentElement.scrollHeight - window.innerHeight - window.scrollY);
    setGarageOpen(true);
  }

  return (
    <ScrollPortfolio
      returnDistanceFromBottom={returnDistance.current}
      onEnterGarage={garageAvailable ? enterGarage : undefined}
    />
  );
}

export default App;
