import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { dependencies } from './package.json';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig(() => ({
  // server: { fs: { allow: ['.', '../shared'] } },
  // add the shared folder for common components sharing between host and remote
  build: {
    target: 'chrome89',
  },
  plugins: [
    federation({
      dts: false,
      name: 'host',
      remotes: {
        remote: {
          type: 'module',
          name: 'remote',
          entry: 'http://localhost:5001/remoteEntry.js',
          entryGlobalName: 'remote',
          shareScope: 'default',
        },
      },
      exposes: {},
      filename: 'remoteEntry.js',
      shared: {
        react: {
          requiredVersion: dependencies.react,
          singleton: true,
        },
      },
    }),
    react(),
    tailwindcss(),
  ],
}));
