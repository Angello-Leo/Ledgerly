// © 2026 Angello Leo. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base: './' makes the built app work from any static host / subfolder.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  server: { host: true, port: 5173, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true }
});
