import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, type EmitterSubscription } from 'react-native';

let zvogelo = false;
let abonimi: EmitterSubscription | null = null;
const degjuesit = new Set<() => void>();

function vendos(vlera: boolean): void {
  if (vlera === zvogelo) return;
  zvogelo = vlera;
  degjuesit.forEach(degjuesi => degjuesi());
}

function abonohu(degjuesi: () => void): () => void {
  degjuesit.add(degjuesi);
  if (!abonimi) {
    abonimi = AccessibilityInfo.addEventListener('reduceMotionChanged', vendos);
    void Promise.resolve(AccessibilityInfo.isReduceMotionEnabled()).then(vlera =>
      vendos(Boolean(vlera))
    );
  }
  return () => {
    degjuesit.delete(degjuesi);
    if (degjuesit.size === 0) {
      abonimi?.remove();
      abonimi = null;
    }
  };
}

/** Cilësimi «Zvogëlo lëvizjen» i telefonit, me një abonim të përbashkët për krejt aplikacionin. */
export function useReduceMotion(): boolean {
  return useSyncExternalStore(abonohu, () => zvogelo);
}
