// Runs before the first paint: colours of the last visit, so nothing flashes. Written by src/ui/theme.ts.
try {
  const saved = JSON.parse(localStorage.getItem('tb-tokens'));
  if (saved) {
    document.documentElement.style.cssText = saved.css;
    document.querySelector('meta[name=theme-color]').content = saved.bg;
  }
} catch {
  // storage is blocked: the default colours stay
}
