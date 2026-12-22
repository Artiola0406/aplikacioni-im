import {
  useCallback,
  useState,
  type ReactNode,
} from 'react';

import { usePushPrekjaNavigimi } from '@/lib/njoftimet/prekja';
import {
  PushGjendjaContext,
  pushGjendjaDefault,
  usePushRegistration,
  type PushGjendja,
} from '@/lib/njoftimet/regjistrimi';

function PushMountBrenda({ children }: { children: ReactNode }) {
  usePushPrekjaNavigimi();
  return children;
}

function PushRegjistrimiMount({
  onGjendjaNdryshoi,
}: {
  onGjendjaNdryshoi: (gjendja: PushGjendja) => void;
}) {
  usePushRegistration(onGjendjaNdryshoi);
  return null;
}

function PushNjoftimetProvider({ children }: { children: ReactNode }) {
  const [gjendja, setGjendja] = useState<PushGjendja>(pushGjendjaDefault);

  const handleGjendja = useCallback((next: PushGjendja) => {
    setGjendja(next);
  }, []);

  return (
    <PushGjendjaContext.Provider value={gjendja}>
      <PushRegjistrimiMount onGjendjaNdryshoi={handleGjendja} />
      <PushMountBrenda>{children}</PushMountBrenda>
    </PushGjendjaContext.Provider>
  );
}

/** Montohet një herë nën SesioniProvider + ProfileProvider. */
export default function PushNjoftimetMount({ children }: { children: ReactNode }) {
  return <PushNjoftimetProvider>{children}</PushNjoftimetProvider>;
}