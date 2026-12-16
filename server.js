import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, readFileSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, 'dist');
const INDEX = join(DIST, 'index.html');

const app = express();
const PORT = process.env.PORT || 5180;

// Vite fingerprints everything under /assets, so it can be cached hard.
// index.html must not be, or a deploy never reaches an open tab.
app.use(
  express.static(DIST, {
    index: false,
    setHeaders: (res, filePath) => {
      const hashed = filePath.startsWith(join(DIST, 'assets'));
      res.setHeader(
        'Cache-Control',
        hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
      );
    },
  }),
);

// Client-side routing: every other path renders the SPA shell.
app.get('*', (_req, res) => {
  if (!existsSync(INDEX)) {
    console.error('dist/index.html is missing — run `npm run build` first.');
    return res
      .status(500)
      .send('<h1>Not built</h1><p>Run <code>npm run build</code> and restart.</p>');
  }
  res.setHeader('Cache-Control', 'no-cache');
  res.send(readFileSync(INDEX, 'utf-8'));
});

const server = app.listen(PORT, () => {
  console.log(`Statistics is being served on port ${PORT}`);
  // ecosystem.config.cjs sets wait_ready, so tell pm2 we are actually listening.
  process.send?.('ready');
});

// Let pm2 finish in-flight requests on restart instead of cutting them off.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
