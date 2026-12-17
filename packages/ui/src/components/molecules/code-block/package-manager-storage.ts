import { migrateStorageKey } from '../../../lib/deprecated.ts';
import { PACKAGE_MANAGERS, type PackageManager } from './transform-command.tsx';

const STORAGE_KEY = 'vendure-ui:code-block:package-manager';
const STORAGE_EVENT = 'vendure-ui:code-block:package-manager-change';
// The 2.x key and event. The key moves on read; the event is sent under both
// names, so a 2.x listener still hears it. Remove in 4.0.
const OLD_STORAGE_KEY = 'vendure-ui-package-manager';
const OLD_STORAGE_EVENT = 'vendure-ui-package-manager-change';

// The choice when localStorage refuses it. It then holds until the page closes.
let unsavedChoice: PackageManager | null = null;

/**
 * Get the stored package manager preference from localStorage
 */
function getStoredPackageManager(): PackageManager {
  if (typeof window === 'undefined') return 'npm';
  if (unsavedChoice) return unsavedChoice;
  migrateStorageKey('localStorage', OLD_STORAGE_KEY, STORAGE_KEY);
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && PACKAGE_MANAGERS.includes(stored as PackageManager)) {
      return stored as PackageManager;
    }
  } catch {
    // localStorage might not be available
  }
  return 'npm';
}

/**
 * Store the package manager preference in localStorage
 */
function setStoredPackageManager(pm: PackageManager): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, pm);
    unsavedChoice = null;
  } catch {
    unsavedChoice = pm;
  }
  // Dispatch a custom event so every CodeBlock on the page can update
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: pm }));
  window.dispatchEvent(new CustomEvent(OLD_STORAGE_EVENT, { detail: pm }));
}

/** Calls `onChange` when the preference changes, on this page or in another tab. */
function subscribeToPackageManager(onChange: () => void) {
  window.addEventListener(STORAGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** A block whose package manager the app controls has no stored choice to follow. */
const subscribeToNothing = () => () => {};

/** The stored choice. A server render and its hydration start with npm. */
const storedSource = {
  subscribe: subscribeToPackageManager,
  getSnapshot: getStoredPackageManager,
  getServerSnapshot: (): PackageManager => 'npm',
};

/**
 * Where a block reads its package manager, for `useSyncExternalStore`. The
 * app's `controlled` value wins, and the stored choice is then neither read nor
 * followed. Without it, the block reads the stored choice.
 */
function packageManagerSource(controlled: PackageManager | undefined) {
  if (controlled === undefined) return storedSource;
  const current = () => controlled;
  return { subscribe: subscribeToNothing, getSnapshot: current, getServerSnapshot: current };
}

/**
 * What choosing a package manager in a block does. Without the app's
 * `controlled` value, the choice becomes the stored one of every block. In both
 * cases `onChange` hears a choice that is not the `current` package manager.
 */
function choosePackageManager(
  chosen: PackageManager,
  {
    controlled,
    current,
    onChange,
  }: {
    controlled: PackageManager | undefined;
    current: PackageManager;
    onChange: ((packageManager: PackageManager) => void) | undefined;
  },
) {
  if (controlled === undefined) setStoredPackageManager(chosen);
  if (chosen !== current) onChange?.(chosen);
}

export {
  choosePackageManager,
  getStoredPackageManager,
  OLD_STORAGE_EVENT,
  OLD_STORAGE_KEY,
  packageManagerSource,
  STORAGE_EVENT,
  STORAGE_KEY,
  setStoredPackageManager,
  subscribeToPackageManager,
};
