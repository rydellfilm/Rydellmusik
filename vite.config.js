import { defineConfig } from 'vite';
// /stems-api goes to the local stem separation helper (tools/stems/stems_server.py)
const proxy = { '/stems-api': { target: 'http://127.0.0.1:5199', changeOrigin: true },
  // sample files whose names have a comma (SM Drums open hi-hat): GitHub sends them with a Content-Disposition header Chrome refuses,
  // so they come through this server with that header removed
  '/gh-raw': { target: 'https://raw.githubusercontent.com', changeOrigin: true, rewrite: p => p.replace(/^\/gh-raw/, ''),
    configure: px => px.on('proxyRes', r => { delete r.headers['content-disposition']; }) } };
export default defineConfig({ base: './', server: { proxy }, preview: { proxy } });
