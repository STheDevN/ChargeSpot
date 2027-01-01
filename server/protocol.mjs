export const statuses = {
  Available: "available",
  Charging: "charging",
  Preparing: "preparing",
  SuspendedEV: "suspended_ev",
  SuspendedEVSE: "suspended_evse",
  Finishing: "finishing",
  Reserved: "reserved",
  Unavailable: "unavailable",
  Faulted: "faulted",
  AVAILABLE: "available",
  OCCUPIED: "occupied",
  CHARGING: "charging",
  OUTOFORDER: "faulted",
  INOPERATIVE: "unavailable",
  RESERVED: "reserved",
};
export function rate(config, member, hour) {
  const price = config.hourly?.[hour] ?? config.rate;
  if (!Number.isSafeInteger(price) || price < 0 || price > 100000)
    throw Error("Invalid rate");
  return Math.round(price * (member ? 0.9 : 1));
}
export function portFor(config, n) {
  if (!Number.isInteger(n) || n <= 0 || !config.ports?.[n])
    throw Error("Unmapped port");
  return config.ports[n];
}
