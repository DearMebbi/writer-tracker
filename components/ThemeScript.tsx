// Runs before the page is drawn, so the wrong theme never flashes
const script = `
(function () {
  var theme = null;
  try { theme = localStorage.getItem('theme'); } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.classList.toggle('dark', theme === 'dark');
})();
`

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}