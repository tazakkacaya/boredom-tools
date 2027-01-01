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
  // Playtest: a free, separate aquarium. Private previews on vercel.app always open in it, because their login can drop the end of a link.
  const { hostname, search } = location;
  if (/[?&]playtest\b/.test(search) || hostname.endsWith('.vercel.app') && hostname !== 'boredom-pdf.vercel.app' && !/[?&]normal\b/.test(search)) root.dataset.playtest = '';
  if ('playtest' in root.dataset || /^#(desktop|tank|link=.*)$/.test(location.hash)) root.classList.add('closed');
}
