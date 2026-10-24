// Studio entry point (CLAUDE.md: `node render.mjs`): runs build.sh with ffmpeg/ffprobe/python on PATH.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const HERE = dirname(fileURLToPath(import.meta.url));
const r = spawnSync('sh', [join(HERE, 'build.sh')], { stdio: 'inherit', env: process.env });
process.exit(r.status ?? 1);
