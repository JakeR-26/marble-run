import { startApp } from './game/app.ts';
startApp(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui')!);
