// Runs before the first paint so a reload never flashes the default color or the open window.
{
  const root = document.documentElement;
  let color;
  try {
    // The default blue changed: people who had the old one move to the new one.
    if (localStorage.getItem('wallpaper') === '#7fb2ff') localStorage.removeItem('wallpaper');
    color = localStorage.getItem('wallpaper');
  } catch { /* storage blocked: use the default */ }
  if (/^#[0-9a-f]{6}$/.test(color)) {
    root.style.setProperty('--desk', color);
    document.querySelector('meta[name=theme-color]').content = color;
  }
  if (location.search === '?playtest' || /^#(desktop|tank)$/.test(location.hash)) root.classList.add('closed');
}
