import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(rootDir, 'dist');
const docsDir = path.resolve(rootDir, 'docs');
const staticDir = fs.existsSync(path.join(distDir, 'index.html')) ? distDir : docsDir;

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.static(staticDir, {index: 'index.html'}));

app.get('*', (_req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${port}`);
});
