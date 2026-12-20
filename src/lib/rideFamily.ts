/**
 * The same ride on different music services is published as separate rides, each timed to that service's real song lengths, so
 * their titles differ only in the trailing minutes ("Pearl Jam: RideDeck 30 ride - 31 min" and "... - 32 min"). Rides whose titles
 * match once that tail is dropped are treated as one ride for invitations. Safe for the browser.
 */
const TAIL = /\s*[-–—]\s*\d+\s*min\s*$/i;
/** The title without the trailing minutes, as shown when a ride is picked for an invitation. */
export const familyTitle = (title: string): string => title.replace(TAIL, "").replace(/\s+/g, " ").trim();
/** Two titles with the same key are versions of one ride. */
export const familyKey = (title: string): string => familyTitle(title).toLowerCase();
