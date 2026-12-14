// src/services/share-result.js
// P4.3-C2 (plan/08 §8.3): per-student Web Share with an explicit download
// fallback. Browser-native only: there is no server or network fallback.
//
// File sharing is used only when navigator.canShare({ files }) confirms the
// actual file. When file sharing is unavailable, the caller-provided fallback
// downloads the single card instead. User cancellation is reported separately
// from a genuine share failure.

export function canShareFile(navigatorRef, file) {
  if (!navigatorRef || typeof navigatorRef.share !== 'function') return false;
  if (typeof navigatorRef.canShare !== 'function') return false;
  try {
    return navigatorRef.canShare({ files: [file] }) === true;
  } catch {
    return false;
  }
}

/**
 * Share one student's result card, or download it when file sharing is not
 * supported.
 * @returns {Promise<{mode: 'shared'|'cancelled'|'downloaded'|'error', code?: string}>}
 */
export async function shareResultFile({
  navigatorRef = globalThis.navigator,
  file,
  fallback,
} = {}) {
  if (!file) return { mode: 'error', code: 'missing-file' };
  if (canShareFile(navigatorRef, file)) {
    try {
      await navigatorRef.share({ files: [file], title: file.name });
      return { mode: 'shared' };
    } catch (error) {
      if (error?.name === 'AbortError') return { mode: 'cancelled' };
      return { mode: 'error', code: 'share-failed' };
    }
  }
  if (typeof fallback === 'function') {
    try {
      await fallback(file);
      return { mode: 'downloaded' };
    } catch {
      return { mode: 'error', code: 'download-failed' };
    }
  }
  return { mode: 'error', code: 'share-unavailable' };
}

export default { canShareFile, shareResultFile };
