import { validateCheckoutUrl } from './checkout';
export const handoffCheckoutUrl = validateCheckoutUrl(import.meta.env.VITE_HANDOFF_CHECKOUT_URL);
