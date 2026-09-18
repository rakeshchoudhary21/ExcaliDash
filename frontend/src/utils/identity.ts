import { getInitialsFromName } from "./user";

export interface UserIdentity {
  id: string;
  name: string;
  initials: string;
  color: string;
}

const DEVICE_ID_KEY = "excalidash-device-id";

const COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
];

const hashString = (input: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

const getCryptoObject = (): Crypto | undefined =>
  typeof globalThis !== "undefined"
    ? globalThis.crypto || (globalThis as any).msCrypto
    : undefined;

const getSecureRandomInt = (maxExclusive: number): number => {
  if (maxExclusive <= 1) return 0;
  const cryptoObj = getCryptoObject();
  if (cryptoObj?.getRandomValues) {
    const buffer = new Uint32Array(1);
    cryptoObj.getRandomValues(buffer);
    return buffer[0] % maxExclusive;
  }
  const perfNow =
    typeof globalThis !== "undefined" &&
    typeof globalThis.performance !== "undefined" &&
    typeof globalThis.performance.now === "function"
      ? globalThis.performance.now()
      : 0;
  const seed = `${Date.now().toString(16)}:${perfNow.toString(16)}`;
  return hashString(seed) % maxExclusive;
};

const generateClientId = (): string => {
  const cryptoObj = getCryptoObject();

  if (cryptoObj?.randomUUID) {
    return cryptoObj.randomUUID();
  }

  if (cryptoObj?.getRandomValues) {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // RFC 4122 variant
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex
      .slice(6, 8)
      .join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
  }

  const perfNow =
    typeof globalThis !== "undefined" &&
    typeof globalThis.performance !== "undefined" &&
    typeof globalThis.performance.now === "function"
      ? globalThis.performance.now()
      : 0;
  const entropy = `${Date.now().toString(16)}-${perfNow.toString(16)}-${getSecureRandomInt(1_000_000_000).toString(16)}`;
  return `id-${hashString(entropy).toString(16)}-${hashString(`${entropy}:2`).toString(16)}`;
};

const getOrCreateBrowserFingerprint = (): string => {
  const existing = localStorage.getItem(DEVICE_ID_KEY);
  if (existing) return existing;
  const generated = generateClientId();
  localStorage.setItem(DEVICE_ID_KEY, generated);
  return generated;
};

const GUEST_DISPLAY_NAME = "Rakesh Choudhary";

export const getUserIdentity = (): UserIdentity => {
  const deviceId = (() => {
    const stored = localStorage.getItem("excalidash-user-id");
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Partial<UserIdentity>;
        if (parsed && typeof parsed.id === "string" && parsed.id.length > 0) {
          return parsed.id;
        }
      } catch {
        // Ignore invalid legacy identity data and fall back to a deterministic guest identity.
      }
    }
    return getOrCreateBrowserFingerprint();
  })();

  const hash = hashString(deviceId);
  const color = COLORS[hash % COLORS.length];

  const identity: UserIdentity = {
    id: deviceId,
    name: GUEST_DISPLAY_NAME,
    initials: getInitialsFromName(GUEST_DISPLAY_NAME),
    color,
  };

  localStorage.setItem("excalidash-user-id", JSON.stringify(identity));
  return identity;
};
