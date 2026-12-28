import { defineConfig } from 'vite';
import pulse16AI from './tools/ai/ai-plugin.js';
import pulse16Quit from './tools/win/quit-plugin.js';
import pulse16Cast from './tools/cast/cast-plugin.js';
import pulse16Remove from './tools/remove/remove-plugin.js';
// /stems-api goes to the local stem separation helper (tools/stems/stems_server.py)
// /voice-api goes to the local voice conversion helper (tools/voice/voice_server.py)
const proxy = { '/stems-api': { target: 'http://127.0.0.1:5199', changeOrigin: true },
  '/voice-api': { target: 'http://127.0.0.1:5200', changeOrigin: true },
  // sample files whose names have a comma (SM Drums open hi-hat): GitHub sends them with a Content-Disposition header Chrome refuses,
  // so they come through this server with that header removed
  '/gh-raw': { target: 'https://raw.githubusercontent.com', changeOrigin: true, rewrite: p => p.replace(/^\/gh-raw/, ''),
    configure: px => px.on('proxyRes', r => { delete r.headers['content-disposition']; }) } };
// /ai-api is the Ask AI helper (tools/ai/ai-plugin.js): it runs inside this local server and keeps the API key on this computer
export default defineConfig({ base: './', plugins: [pulse16AI(), pulse16Quit(), pulse16Remove(), pulse16Cast()], server: { proxy }, preview: { proxy } });
