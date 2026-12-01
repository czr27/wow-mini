import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';

function artResourcesPlugin(): Plugin {
  const artDir = path.resolve(__dirname, '../../../ART');
  const artResourcesDir = path.resolve(artDir, 'resources');

  const getArtFiles = (): string[] => {
    try {
      if (fs.existsSync(artResourcesDir)) {
        return fs.readdirSync(artResourcesDir).filter((file) => {
          if (file.startsWith('.') || file === 'manifest.json') return false;
          const fullPath = path.join(artResourcesDir, file);
          return fs.statSync(fullPath).isFile();
        });
      }
    } catch (e) {
      console.warn('[artResourcesPlugin] Error reading ART/resources:', e);
    }
    return [];
  };

  const getArtManifest = () => {
    const files = getArtFiles();
    const hashes: Record<string, string> = {};
    for (const file of files) {
      try {
        const buf = fs.readFileSync(path.join(artResourcesDir, file));
        hashes[file] = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
      } catch {
        // skip unreadable file
      }
    }
    return { files, hashes, updatedAt: Date.now() };
  };

  const syncManifest = (targetDir: string) => {
    try {
      const manifest = getArtManifest();
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const manifestPath = path.join(targetDir, 'manifest.json');
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[artResourcesPlugin] Error syncing manifest:', e);
    }
  };

  return {
    name: 'art-resources-plugin',
    configureServer(server) {
      // Sync manifest at dev server startup
      syncManifest(artResourcesDir);

      // Watch ART/resources directory for additions / modifications
      server.watcher.add(artResourcesDir);
      server.watcher.on('all', (_event, filePath) => {
        if (filePath.startsWith(artResourcesDir) && path.basename(filePath) !== 'manifest.json') {
          syncManifest(artResourcesDir);
          server.ws.send({
            type: 'custom',
            event: 'art-resources-changed',
            data: getArtManifest(),
          });
        }
      });

      // API endpoint: /api/art-resources returns the list and hashes of files in ART/resources
      server.middlewares.use('/api/art-resources', (_req, res) => {
        const manifest = getArtManifest();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(JSON.stringify(manifest));
      });

      // API endpoint: read/save src/combat/skillVfxBindings.json directly with rename backup
      const skillVfxJsonPath = path.resolve(__dirname, 'src/combat/skillVfxBindings.json');
      server.middlewares.use('/api/skill-vfx-bindings', (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (req.method === 'GET' && (urlPath === '' || urlPath === '/' || urlPath === '/latest')) {
          try {
            const raw = fs.readFileSync(skillVfxJsonPath, 'utf-8');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(raw);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
          return;
        }
        if (req.method === 'POST' && urlPath === '/save') {
          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          req.on('end', () => {
            try {
              const bodyStr = Buffer.concat(chunks).toString('utf-8');
              const parsed = JSON.parse(bodyStr);
              if (!parsed || !Array.isArray(parsed.classes) || !Array.isArray(parsed.dungeons)) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.end(JSON.stringify({ ok: false, error: 'JSON 缺少 classes 或 dungeons 字段' }));
                return;
              }
              parsed.updatedAt = new Date().toISOString();

              let backupFile: string | null = null;
              if (fs.existsSync(skillVfxJsonPath)) {
                const now = new Date();
                const pad = (n: number) => String(n).padStart(2, '0');
                const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
                let candidate = `skillVfxBindings.backup-${stamp}.json`;
                let backupFullPath = path.join(path.dirname(skillVfxJsonPath), candidate);
                if (fs.existsSync(backupFullPath)) {
                  candidate = `skillVfxBindings.backup-${stamp}-${now.getMilliseconds()}.json`;
                  backupFullPath = path.join(path.dirname(skillVfxJsonPath), candidate);
                }
                fs.renameSync(skillVfxJsonPath, backupFullPath);
                backupFile = candidate;

                // 只保留最近 10 份 skillVfxBindings.backup-*.json 备份，自动清理更早的备份
                try {
                  const backupDir = path.dirname(skillVfxJsonPath);
                  const backups = fs
                    .readdirSync(backupDir)
                    .filter((f) => /^skillVfxBindings\.backup-.*\.json$/i.test(f))
                    .sort((a, b) => b.localeCompare(a));
                  for (const oldFile of backups.slice(10)) {
                    fs.unlinkSync(path.join(backupDir, oldFile));
                  }
                } catch {
                  // ignore cleanup errors
                }
              }

              fs.writeFileSync(skillVfxJsonPath, JSON.stringify(parsed, null, 2) + '\n', 'utf-8');
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(
                JSON.stringify({
                  ok: true,
                  backupFile,
                  savedPath: 'src/combat/skillVfxBindings.json',
                })
              );
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ ok: false, error: String(err) }));
            }
          });
          return;
        }
        next();
      });

      // Static file server: /ART/* directly serves files from the ART/ directory
      server.middlewares.use('/ART', (req, res, next) => {
        const decodedUrl = decodeURIComponent(req.url || '');
        const [rawPath, queryStr] = decodedUrl.replace(/^\//, '').split('?');
        const filePath = path.resolve(artDir, rawPath);

        // Security check: restrict access to within artDir
        if (!filePath.startsWith(artDir)) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          const mimeTypes: Record<string, string> = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
            '.gif': 'image/gif',
            '.json': 'application/json',
          };
          res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
          const hasVersionQuery = Boolean(queryStr && /(?:^|&)h=/.test(queryStr));
          if (hasVersionQuery && ext !== '.json') {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      });
    },

    handleHotUpdate({ file, server }) {
      const norm = path.resolve(file);
      const skillVfxJsonPath = path.resolve(__dirname, 'src/combat/skillVfxBindings.json');
      if (
        norm === skillVfxJsonPath ||
        /skillVfxBindings\..*\.json$/i.test(path.basename(norm))
      ) {
        const mods = server.moduleGraph.getModulesByFile(norm);
        if (mods) {
          mods.forEach((mod) => {
            server.moduleGraph.invalidateModule(mod);
          });
        }
        // 阻止审批页自动保存 skillVfxBindings.json 时触发全页刷新打断编辑
        return [];
      }
    },

    // In build mode, copy all ART/resources (including pixelized .jpg/.svg) to dist/ART/resources and generate manifest
    closeBundle() {
      try {
        const distArtDir = path.resolve(__dirname, 'dist/ART');
        const distArtResourcesDir = path.resolve(distArtDir, 'resources');
        if (fs.existsSync(artResourcesDir)) {
          fs.mkdirSync(distArtResourcesDir, { recursive: true });
          const distFiles: string[] = [];
          const distHashes: Record<string, string> = {};
          for (const entry of fs.readdirSync(artResourcesDir, { withFileTypes: true })) {
            if (!entry.isFile() || entry.name.startsWith('.') || entry.name === 'manifest.json') continue;
            const srcFile = path.join(artResourcesDir, entry.name);
            const dstFile = path.join(distArtResourcesDir, entry.name);
            fs.copyFileSync(srcFile, dstFile);
            distFiles.push(entry.name);
            distHashes[entry.name] = crypto.createHash('sha256').update(fs.readFileSync(dstFile)).digest('hex').slice(0, 12);
          }
          fs.writeFileSync(
            path.join(distArtResourcesDir, 'manifest.json'),
            JSON.stringify({ files: distFiles, hashes: distHashes, updatedAt: Date.now() }, null, 2),
            'utf-8'
          );
        }
      } catch (err) {
        console.warn('[artResourcesPlugin] Failed to copy ART resources to dist:', err);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), artResourcesPlugin()],
  optimizeDeps: {
    exclude: ['@cata-raid-sim/engine'],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    fs: {
      allow: [
        path.resolve(__dirname, '../../..'), // allow root wow_simu workspace
      ],
    },
    proxy: {
      // Proxy fallback on the Vite host machine; browser clients use resolveGameApiBaseUrl (same host as page)
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        timeout: 8000,
        proxyTimeout: 8000,
      },
      '/ws-proxy': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
        rewrite: () => '/',
        timeout: 8000,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
