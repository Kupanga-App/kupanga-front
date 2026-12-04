// Chargé dans <head> avant Angular (fichier séparé : la politique CSP interdit les scripts écrits dans la page)
// Thème choisi dans le compte, appliqué avant le premier rendu (pas de passage du clair au sombre)
try {
  var t = localStorage.getItem('kp_theme');
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
} catch (e) {}
// Proposition d’installation arrivée avant le démarrage d’Angular : gardée pour le bandeau « Installer »
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__kpInstallation = e; });
