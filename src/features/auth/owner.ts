import { useSyncExternalStore } from "react";

/**
 * A device-local owner gate for destructive actions (deleting a project).
 *
 * It is a lock on this browser, not an account system: the passphrase is salted and hashed
 * with SHA-256 and the digest is kept in localStorage, and nothing is ever sent anywhere.
 * Whoever can read this browser's storage can also read the projects, so the panel says so
 * rather than pretending the records are encrypted.
 */
const CRED_KEY = "earthos.owner.v1";
const SESSION_KEY = "earthos.owner.session.v1";
const EVENT = "earthos:owner";

export type OwnerCredentials = { user: string; salt: string; hash: string; claimedAt: string };

function readCredentials(): OwnerCredentials | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OwnerCredentials>;
    if (
      typeof parsed.user !== "string" ||
      typeof parsed.salt !== "string" ||
      typeof parsed.hash !== "string"
    )
      return null;
    return {
      user: parsed.user,
      salt: parsed.salt,
      hash: parsed.hash,
      claimedAt: parsed.claimedAt ?? "",
    };
  } catch {
    return null;
  }
}

function notify() {
  window.dispatchEvent(new Event(EVENT));
}

async function hashPassphrase(passphrase: string, salt: string) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle)
    throw new Error(
      "This browser cannot hash a passphrase here. Open the site over https or on localhost.",
    );
  const bytes = await subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${passphrase}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** True once this browser has an owner passphrase. */
export function hasOwner() {
  return readCredentials() !== null;
}

/** The name of the owner account on this device, if one has been claimed. */
export function ownerName() {
  return readCredentials()?.user ?? null;
}

/** The signed-in owner for this tab, or null. */
export function currentOwner(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function isSignedIn() {
  return currentOwner() !== null;
}

/** First use: set the username and passphrase that will guard deletes in this browser. */
export async function claimOwner(user: string, passphrase: string) {
  if (readCredentials())
    throw new Error("This device already has an owner passphrase. Sign in instead.");
  const name = user.trim();
  if (name.length < 2) throw new Error("Use a username of at least 2 characters.");
  if (passphrase.length < 6) throw new Error("Use a passphrase of at least 6 characters.");
  if (!globalThis.crypto?.subtle)
    throw new Error(
      "This browser cannot hash a passphrase here. Open the site over https or on localhost.",
    );
  const salt = randomSalt();
  const credentials: OwnerCredentials = {
    user: name,
    salt,
    hash: await hashPassphrase(passphrase, salt),
    claimedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CRED_KEY, JSON.stringify(credentials));
    window.sessionStorage.setItem(SESSION_KEY, name);
  } catch {
    throw new Error("This browser refused local storage, so the passphrase cannot be kept.");
  }
  notify();
}

/** Check a username and passphrase against the digest stored on this device. */
export async function signIn(user: string, passphrase: string) {
  const credentials = readCredentials();
  if (!credentials) throw new Error("No owner passphrase is set on this device yet.");
  const hash = await hashPassphrase(passphrase, credentials.salt);
  if (credentials.user.toLowerCase() !== user.trim().toLowerCase() || hash !== credentials.hash)
    return false;
  try {
    window.sessionStorage.setItem(SESSION_KEY, credentials.user);
  } catch {
    throw new Error("This browser refused session storage, so you cannot stay signed in.");
  }
  notify();
  return true;
}

export function signOut() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable: the tab was never signed in */
  }
  notify();
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === CRED_KEY || e.key === SESSION_KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The signed-in owner for this tab; null while signed out. */
export function useOwner() {
  return useSyncExternalStore(
    subscribe,
    () => currentOwner(),
    () => null,
  );
}
