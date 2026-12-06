// Keep JSON-LD as data, even when CMS or studio content contains </script>.
// This preserves the JSON values without allowing HTML/script injection.
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
