import './stil.css';
import { App } from './app';
import { bildpaketLaden } from './bilder';
import { titel } from './ebenen/start';
import { einstellung } from './speicher';

const app = new App(document.getElementById('app')!);
void bildpaketLaden(einstellung('bildpaket', 'neutral')).then(() => app.zeige(titel));
(window as unknown as { tresorApp: App }).tresorApp = app;
