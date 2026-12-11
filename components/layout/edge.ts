import { motionValue } from "framer-motion";

/**
 * The sidebar's live dent, shared so the main screen's left edge can bulge along with it.
 * y: dent centre (viewport px) · s: half-height (px) · depth: how far it goes in (px, 0 = straight).
 * Written by components/layout/Sidebar.tsx, read by components/layout/ScreenEdge.tsx.
 */
export const sideDent = { y: motionValue(0), s: motionValue(0), depth: motionValue(0) };
