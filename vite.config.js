import { defineConfig } from 'vite';
// /stems-api goes to the local stem separation helper (tools/stems/stems_server.py)
// /voice-api goes to the local voice conversion helper (tools/voice/voice_server.py)
const proxy = { '/stems-api': { target: 'http://127.0.0.1:5199', changeOrigin: true }, '/voice-api': { target: 'http://127.0.0.1:5200', changeOrigin: true } };
export default defineConfig({ base: './', server: { proxy }, preview: { proxy } });
