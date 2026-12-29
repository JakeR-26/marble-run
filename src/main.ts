import { startApp } from './game/app.ts';
import { noZoom } from './ui/nozoom.ts';
noZoom();
startApp(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui')!);
