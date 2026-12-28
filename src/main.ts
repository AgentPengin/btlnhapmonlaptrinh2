import { mountApp } from './ui/app.ts';
import './ui/style.css';

const app = document.getElementById('app');
if (app) mountApp(app);
