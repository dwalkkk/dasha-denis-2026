"""Verify the shipped source and asset allowlists without inspecting build caches."""
from pathlib import Path
import re, json, base64
ROOT=Path(__file__).resolve().parents[1]
SKIP={'.git','target','__pycache__','evidence'}
def check():
    all_files=[p for p in ROOT.rglob('*') if p.is_file() and not SKIP.intersection(p.relative_to(ROOT).parts)]
    runtime=[p for p in all_files if p.suffix.lower() in {'.js','.css','.html','.json'}]
    brands=re.compile(r'Миш[аиыеу]|Медведево|Астрон|Корол[её]в|Красное|(?<![a-z])audi(?![a-z])|misha-dasha|md2026_|(?<![a-z])misha(?![a-z])',re.I)
    pictographs=re.compile('[\U0001f000-\U0001faff\u2600-\u26ff\u2700-\u27bf\ufe0f\u200d]')
    for p in runtime:
        s=p.read_text(encoding='utf-8-sig')
        assert not brands.search(s),(p,brands.search(s))
        assert not pictographs.search(s),(p,pictographs.search(s))
    for p in all_files:
        rel=p.relative_to(ROOT).as_posix()
        assert not re.search(r'^(?:admin/|media/sprites/(?:npcs/|nano/|farm-|audi_|astron_)|media/sprites/characters/(?:misha_|koroleva_|couple_)|boss-arena\.js$|epilogue\.js$|seasons\.js$|farm-.*\.js$)',rel,re.I),rel
        if rel.startswith('media/sfx/') and p.suffix.lower() in {'.wav','.mp3','.m4a','.ogg'}:
            assert rel.startswith('media/sfx/cozy/') and not re.search('dialog-|speech-|music|soundtrack|farm-|mx-blue',p.name,re.I),rel
    for name in ['perm-map.js','interiors.js','perm-interiors.js','trail.js']:
        assert 'fillText' not in (ROOT/name).read_text('utf-8')
    storage=set()
    for p in runtime:storage.update(re.findall(r'\bdd2026_[a-z_0-9]+',p.read_text('utf-8-sig')))
    assert storage=={'dd2026_story_v1','dd2026_trail_v1','dd2026_settings_v1'},storage
    raw=(ROOT/'media/sfx/sfx-offline.js').read_text('ascii')
    offline=json.loads(raw.split('Object.freeze(',1)[1].strip().removesuffix(');'))
    for rel,uri in offline.items():
        assert base64.b64decode(uri.split(',',1)[1])==(ROOT/rel).read_bytes(),rel
    print(f'PASS: {len(runtime)} shipped JS/HTML/CSS/JSON files, 0 legacy references, 0 pictographs; three save keys; 0 baked text calls; {len(offline)} exact offline recordings.')
if __name__=='__main__':check()
