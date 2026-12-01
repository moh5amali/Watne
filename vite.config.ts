import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Create 404.html fallback and sync a lean static bundle to docs/
          const distIndex = path.join(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, path.join(distDir, '404.html'));

            const docsDir = path.resolve(rootDir, 'docs');
            fs.rmSync(docsDir, {recursive: true, force: true});
            fs.mkdirSync(docsDir, {recursive: true});

            for (const fileName of ['index.html', '404.html', '.nojekyll', '.htaccess', '_redirects']) {
              const srcFile = path.join(distDir, fileName);
              if (fs.existsSync(srcFile)) {
                fs.copyFileSync(srcFile, path.join(docsDir, fileName));
              }
            }

            const builtAssetsDir = path.join(distDir, 'assets');
            if (fs.existsSync(builtAssetsDir)) {
              const docsAssetsDir = path.join(docsDir, 'assets');
              fs.mkdirSync(docsAssetsDir, {recursive: true});
              for (const entry of fs.readdirSync(builtAssetsDir, {withFileTypes: true})) {
                if (entry.isFile()) {
                  fs.copyFileSync(
                    path.join(builtAssetsDir, entry.name),
                    path.join(docsAssetsDir, entry.name)
                  );
                }
              }
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
