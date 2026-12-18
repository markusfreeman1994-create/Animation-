from pathlib import Path
src = Path(__file__).parent / 'src'
code = '\n'.join((src / f'{name}.js').read_text(encoding='utf8') for name in ['rig','mesh','view','editor'])
page = (src / 'index.html').read_text(encoding='utf8').replace('/*STYLE*/',(src/'style.css').read_text(encoding='utf8')).replace('/*CODE*/',code)
(src.parent/'FPS-Animation-Studio.html').write_text(page,encoding='utf8')
