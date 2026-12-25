"""Tes lokal tanpa mengubah template atau menimpa project."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageStat

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--render', action='store_true')
args = parser.parse_args()
base = Path(__file__).resolve().parent
assert 'Permission is hereby granted' in (base / 'template/vendor/LICENSE.txt').read_text(encoding='utf8')
assert (base / 'template/fonts/OFL.txt').stat().st_size > 0


def run(*cmd, reject=False):
    result = subprocess.run(cmd, cwd=root, capture_output=True, text=True, encoding='utf8')
    if reject:
        assert result.returncode, cmd
    elif result.returncode:
        sys.exit(result.stderr or result.stdout)
    return result.stdout


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp) / 'story'
    shutil.copytree(base / 'template', root)
    (root / 'work').mkdir()
    for script in (root / 'scripts').glob('*.sh'):
        run('bash', '-n', 'scripts/' + script.name)
    for script in (root / 'scripts').glob('*.mjs'):
        run('node', '--check', script)
    for script in (root / 'scripts').glob('*.py'):
        compile(script.read_text(encoding='utf8'), script.name, 'exec')
    shots = sorted((root / 'shots').glob('*.js'))
    assert len(shots) == 6
    for i, shot in enumerate(shots, 1):
        output = f'work/{i:02d}.html'
        run(sys.executable, 'scripts/merge.py', shot, output)
        html = (root / output).read_text(encoding='utf8')
        assert html.count('window.__draw=') == 1 and shot.read_text(encoding='utf8').strip() in html
        js = html.split('<script>')[-1].split('</script>')[0]
        assert 'function shotAt(' in js
        (root / 'work/check.js').write_text(js, encoding='utf8')
        run('node', '--check', 'work/check.js')
    run(sys.executable, 'scripts/merge.py', shots[0], 'work/01.html', reject=True)
    words = base / 'references/example/audio/word_timings.json'
    run(sys.executable, 'scripts/captions.py', words, 'work/test.ass')
    assert (root / 'work/test.ass').read_text(encoding='utf8').count('Dialogue:') == len(json.loads(words.read_text(encoding='utf8')))
    run(sys.executable, 'scripts/captions.py', words, 'work/test.ass', reject=True)
    cmd = ['bash', 'scripts/render.sh', 'shot', 'work/01.html', 'work/s01.mp4', '0.5']
    run('env', 'FPS=31', *cmd, reject=True)
    print('OK: 6 blok SHOT, sintaks, caption, proteksi output dan batas FPS')
    if args.render:
        run('env', 'WIDTH=360', 'bash', 'scripts/render.sh', 'still', 'work/01.html', '1.3', 'work/test.jpg')
        with Image.open(root / 'work/test.jpg') as im:
            assert im.size == (360, 640) and min(ImageStat.Stat(im).stddev) > 10
        cmd = ['env', 'WIDTH=720', 'FPS=24', *cmd]
        run(*cmd)
        checkpoint = root / 'work/s01.mp4'
        saved = checkpoint.read_bytes(), checkpoint.stat().st_mtime_ns
        assert 'Checkpoint valid' in run(*cmd)
        assert saved == (checkpoint.read_bytes(), checkpoint.stat().st_mtime_ns)
        run(*cmd[:-1], '0.75', reject=True)
        checkpoint.write_bytes(saved[0][:64])
        run(*cmd, reject=True)
        assert checkpoint.read_bytes() == saved[0][:64]
        print('OK: preview 360×640, render 720×1280 24 fps, checkpoint dan penolakan revisi yang berbeda')
