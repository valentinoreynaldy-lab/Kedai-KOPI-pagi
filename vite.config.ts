import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function singleFileOfflinePlugin(): Plugin {
  return {
    name: 'single-file-offline-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlEntry = bundle['index.html'];
      if (!htmlEntry || htmlEntry.type !== 'asset') {
        return;
      }

      let html =
        typeof htmlEntry.source === 'string'
          ? htmlEntry.source
          : Buffer.from(htmlEntry.source).toString('utf-8');

      const jsChunks: Array<{fileName: string; code: string}> = [];
      const cssAssets: Array<{fileName: string; source: string}> = [];

      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type === 'chunk' && fileName.endsWith('.js')) {
          jsChunks.push({fileName, code: output.code});
        } else if (output.type === 'asset' && fileName.endsWith('.css')) {
          const cssText =
            typeof output.source === 'string'
              ? output.source
              : Buffer.from(output.source).toString('utf-8');
          cssAssets.push({fileName, source: cssText});
        }
      }

      for (const css of cssAssets) {
        const escapedName = css.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const linkRegex = new RegExp(
          `<link[^>]*href=["'](?:\\.?\\/)?${escapedName}["'][^>]*>`,
          'gi'
        );
        const safeCss = css.source.replace(/<\/style/gi, '<\\/style');
        if (linkRegex.test(html)) {
          html = html.replace(linkRegex, () => `<style>${safeCss}</style>`);
        } else {
          html = html.replace('</head>', () => `<style>${safeCss}</style></head>`);
        }
        delete bundle[css.fileName];
      }

      const inlinedScripts: string[] = [];
      for (const chunk of jsChunks) {
        const escapedName = chunk.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const scriptRegex = new RegExp(
          `<script[^>]*src=["'](?:\\.?\\/)?${escapedName}["'][^>]*>\\s*<\\/script>`,
          'gi'
        );
        if (scriptRegex.test(html)) {
          html = html.replace(scriptRegex, () => '');
        }
        const safeJs = chunk.code.replace(/<\/script/gi, '<\\/script');
        inlinedScripts.push(`<script type="module">${safeJs}</script>`);
        delete bundle[chunk.fileName];
      }

      if (inlinedScripts.length > 0) {
        html = html.replace(
          '</body>',
          () => `${inlinedScripts.join('\n')}\n</body>`
        );
      }

      htmlEntry.source = html;
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      singleFileOfflinePlugin(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      assetsInlineLimit: 100_000_000,
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
