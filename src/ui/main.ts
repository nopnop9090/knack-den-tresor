import './stil.css';
import { App } from './app';
import { bildpaketLaden } from './bilder';
import { titel } from './ebenen/start';
import { einstellung } from './speicher';

const app = new App(document.getElementById('app')!);
if (import.meta.env.DEV) (window as unknown as { __app: App }).__app = app; // nur für Browsertests
void bildpaketLaden(einstellung('bildpaket', 'neutral')).then(() => app.zeige(titel));
(window as unknown as { tresorApp: App }).tresorApp = app;

// PWA: Service Worker nur im fertigen Build und nur, wenn die Umgebung ihn erlaubt (eingebettete Ansichten oft nicht)
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* ohne Offline-Modus weiter */ }); });
}
