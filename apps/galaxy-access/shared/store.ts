export interface Store {
  address: string;
  username: string;
  password: string;
  /** What must never appear in notes that others can read. */
  secrets: string[];
  timeZone: string;
}

/** The only store that tests may change. */
export const storeName = "PINK TESTING NATIVE";

// The app refuses the sign-in when the browser or device has another one: "Invalid time zone".
export const timeZone = "America/Phoenix";

/** The only place that says which store a test uses. So each worker can get a store of its own later. */
export function testStore(): Store {
  const address = env("STAGING_WEB_URL");
  const username = env("STAGING_WEB_USERNAME");
  const password = env("STAGING_WEB_PASSWORD");
  return { address, username, password, timeZone, secrets: [new URL(address).host, username, password] };
}

export function env(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(
      `${name} is missing. Start the tests with \`mise run test:web\` or \`mise run test:android\`.`,
    );
  return value;
}

/** A day in the store, such as "Thursday, December 24, 2026". It can be another day than on this computer. */
export function storeDay(daysFromToday: number, now = new Date()): string {
  const day = new Date(now.getTime() + daysFromToday * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone }).format(day);
}
