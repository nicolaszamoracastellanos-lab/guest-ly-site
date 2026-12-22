import { createContext, useContext } from 'react';

import type { PlanId } from '../pricing';

export type { PlanId };

export interface WizardApi {
  /** Open the order form, optionally with a plan and the guest count picked. */
  open: (plan?: PlanId, guests?: string) => void;
}

export const WizardContext = createContext<WizardApi>({ open: () => {} });

export function useWizard(): WizardApi {
  return useContext(WizardContext);
}
