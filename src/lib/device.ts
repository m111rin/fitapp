const isIos = (): boolean =>
  /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** iOS has no install button of its own, so the settings explain the way. Not needed once the app is installed. */
export const canInstall = (): boolean => isIos() && !matchMedia('(display-mode: standalone)').matches;
