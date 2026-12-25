// © 2026 Leo Angello P. Visto. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
import logo from './assets/logo.png';
import './app.css';
import './fonts/font.css';
import { mount } from 'svelte';
import App from './App.svelte';

const app = mount(App, { target: document.getElementById('app') });

export default app;

// Use the logo as the browser tab icon.
const icon = document.querySelector("link[rel~='icon']") || document.head.appendChild(document.createElement('link'));
icon.rel = 'icon';
icon.type = 'image/png';
icon.href = logo;
