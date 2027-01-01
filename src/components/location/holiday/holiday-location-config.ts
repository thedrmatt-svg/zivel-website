const HOLIDAY_ENABLED_LOCATIONS = new Set([
  "georgia/buckhead",
  "georgia/windermere",
  "florida/coral-gables",
  "florida/hollywood",
  "colorado/parker",
  "colorado/briargate",
  "colorado/highlands-ranch",
  "arkansas/rogers",
  "arkansas/bentonville",
  "utah/riverton",
  "arkansas/fayetteville",
  "louisiana/metairie",
  "kentucky/newport",
]);

// Seasonal exception: set false to restore the normal signup gate even while
// holiday presentation remains enabled. Disabling holiday mode also restores it.
export const HOLIDAY_PRICING_SIGNUP_PAUSED = true;

// Main location pages using the studio photo with an info-style hero and a black
// trust bar. Their pricing pages keep their own seasonal setting.
const EVERGREEN_MAIN_PAGE = new Set([
  "colorado/parker", "arkansas/bentonville", "arkansas/rogers", "georgia/buckhead", "georgia/windermere",
  "utah/riverton", "kentucky/newport", "florida/hollywood", "florida/coral-gables",
]);

export function hasEvergreenMainPage(stateSlug: string, citySlug: string): boolean {
  return EVERGREEN_MAIN_PAGE.has(`${stateSlug}/${citySlug}`);
}

export function isHolidayLocation(stateSlug: string, citySlug: string): boolean {
  return HOLIDAY_ENABLED_LOCATIONS.has(`${stateSlug}/${citySlug}`);
}
