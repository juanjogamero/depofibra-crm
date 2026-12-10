import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'/',build:{outDir:'dist-real',sourcemap:false,assetsInlineLimit:10000000,modulePreload:false,rollupOptions:{output:{inlineDynamicImports:true}}}});
