import assert from 'node:assert/strict';
import {existsSync, readFileSync, statfsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const mib = 1024 ** 2;
const read = file => existsSync(file) ? readFileSync(file, 'utf8').trim() : '';
export function guard(dir, min) {
  const disk = statfsSync(dir);
  assert(disk.bavail * disk.bsize >= 5 * 1024 * mib, 'Ruang kosong kurang dari 5 GiB');
  if (process.platform !== 'linux') return;
  const info = read('/proc/meminfo');
  const kb = key => Number(info.match(new RegExp(`^${key}:\\s+(\\d+)`, 'm'))?.[1]) / 1024;
  let ram = kb('MemAvailable');
  const max = read('/sys/fs/cgroup/memory.max');
  const swap = read('/sys/fs/cgroup/memory.swap.max');
  if (Number(swap) > 0) assert(Number(swap) - Number(read('/sys/fs/cgroup/memory.swap.current')) >= 150 * mib, 'Swap cgroup kurang dari 150 MiB');
  if (max && max !== 'max') ram = Math.min(ram, (Number(max) - Number(read('/sys/fs/cgroup/memory.current'))) / mib);
  assert(ram >= min, `RAM tersedia ${Math.floor(ram)} MiB, perlu ${min} MiB`);
  assert(swap === '0' || !kb('SwapTotal') || kb('SwapFree') >= 150, 'Swap tersisa kurang dari 150 MiB');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) guard(process.argv[2] || '.', 1024);
