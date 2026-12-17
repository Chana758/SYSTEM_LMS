// Set only on the public demo site. The demo password is meant to be public:
// those accounts are read-only and hold sample data.
export const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || ''
export const IS_DEMO_SITE = DEMO_PASSWORD !== ''
