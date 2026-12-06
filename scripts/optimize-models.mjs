import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const names = ['arc_reactor', 'coffee_machine', 'generator', 'honda_cr-v', 'macbook_air_m4'];
const cliIndex = process.argv.indexOf('--cli');
const cli = cliIndex >= 0 ? process.argv[cliIndex + 1] : null;
const temporary = await mkdtemp(path.join(tmpdir(), 'portfolio4-models-'));
const outputDirectory = 'public/models/optimized';
await mkdir(outputDirectory, { recursive: true });

function transform(args) {
  const command = cli ? process.execPath : 'npm';
  const prefix = cli ? [cli] : ['exec', '--yes', '--package=@gltf-transform/cli@4.2.1', '--', 'gltf-transform'];
  const result = spawnSync(command, [...prefix, ...args], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Model transform failed: ${args[0]}`);
}

const manifest = [];
try {
  for (const name of names) {
    const input = `public/models/${name}.glb`;
    const textures = path.join(temporary, `${name}.glb`);
    const output = `${outputDirectory}/${name}.glb`;
    transform(['webp', input, textures, '--lossless', 'true']);
    const textureInput = (await stat(textures)).size < (await stat(input)).size ? textures : input;
    transform(['meshopt', textureInput, output, '--level', 'high']);
    manifest.push({ file: `${name}.glb`, originalBytes: (await stat(input)).size, optimizedBytes: (await stat(output)).size });
  }
  await writeFile(`${outputDirectory}/manifest.json`, JSON.stringify({ tool: '@gltf-transform/cli@4.2.1', textures: 'lossless WebP when smaller; source textures otherwise', geometry: 'Meshopt high', models: manifest }, null, 2) + '\n');
  console.table(manifest);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
