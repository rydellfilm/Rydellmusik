import { defineConfig } from 'vite';
import pulse16AI from './tools/ai/ai-plugin.js';
// /stems-api goes to the local stem separation helper (tools/stems/stems_server.py)
const proxy = { '/stems-api': { target: 'http://127.0.0.1:5199', changeOrigin: true } };
// /ai-api is the Ask AI helper (tools/ai/ai-plugin.js): it runs inside this local server and keeps the API key on this computer
export default defineConfig({ base: './', plugins: [pulse16AI()], server: { proxy }, preview: { proxy } });
