export const checked = "2027-01-02";
export const expires = "2027-01-16T00:00:00.000Z";
export const deadline = "January 15, 2027 at 4:00 PM PT (January 16, 2027 at 00:00 UTC)";
export const warning = "Do not travel on this information at or after " + deadline + ".";
export function freshness(now: Date) {
  const t = now.getTime();
  return t >= Date.parse(checked+"T00:00:00Z") && t < Date.parse(expires);
}
