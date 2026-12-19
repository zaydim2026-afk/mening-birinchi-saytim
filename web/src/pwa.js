/* PWA o'rnatish taklifini erta ushlab olamiz — splash ekrandagi logotip tugmasi ishlatadi. */
let taklif = null;

export function ornatishTaklifiniKuzat() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    taklif = event;
  });
  window.addEventListener('appinstalled', () => {
    taklif = null;
  });
}

export function ornatishTaklifiniOl() {
  const joriy = taklif;
  taklif = null;
  return joriy;
}

/** Ilova allaqachon o'rnatilgan (standalone) holda ochilganmi. */
export function ornatilganmi() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.navigator.standalone === true,
  );
}
