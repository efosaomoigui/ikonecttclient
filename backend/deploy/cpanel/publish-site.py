"""Install a verified static artifact without replacing the existing CMS/assets tree."""
import hashlib, json, os, re, shutil, sys, tarfile, time
from pathlib import Path
home=Path.home();root=home/'ikonectt-backend';web=home/'public_html'
archive=root/'incoming/website-release.tar.gz'
release_id=str(int(time.time()))
staging=web/('ikonectt-staging-'+release_id)
staging.mkdir(mode=0o755)
with tarfile.open(str(archive),'r:gz') as source:
    for entry in source.getmembers():
        destination=(staging/entry.name).resolve()
        if staging.resolve() not in destination.parents or entry.issym() or entry.islnk():raise RuntimeError('Unsafe release archive')
    source.extractall(str(staging))
manifest=json.loads((staging/'release.json').read_text())
if manifest.get('template')!='option-e' or manifest.get('admin')!='live':raise RuntimeError('Expected the single-template live release')
for name,expected in manifest['files'].items():
    file=(staging/name).resolve()
    if staging.resolve() not in file.parents or hashlib.sha256(file.read_bytes().replace(b'\r\n',b'\n')).hexdigest()!=expected:raise RuntimeError('Release file verification failed')
if not (staging/'shared/location-display.js').exists():raise RuntimeError('Coverage formatter is missing')
shutil.copy2(str(root/'app/backend/deploy/cpanel/admin.htaccess'),str(staging/'admin/.htaccess'))
backups=root/'shared/website-releases';backups.mkdir(exist_ok=True);os.chmod(str(backups),0o700)
configuration=web/'.htaccess';original=configuration.read_text()
(backups/('htaccess-'+release_id)).write_text(original)
live=web/'ikonectt-site'
if live.exists():
    if live.is_symlink() or not (live/'release.json').exists():raise RuntimeError('Existing live folder is not an owned release')
    live.rename(backups/('site-'+release_id))
staging.rename(live)
rules=(root/'app/backend/deploy/cpanel/site-rules.htaccess').read_text()
original=re.sub(r'# BEGIN IKONECTT LIVE WEBSITE\n.*?# END IKONECTT LIVE WEBSITE\n?', '', original, flags=re.S)
temporary=web/'.htaccess.ikonectt-release';temporary.write_text(rules+'\n'+original);os.replace(str(temporary),str(configuration))
print(json.dumps({'published':True,'commit':manifest['commit'],'template':'option-e','admin':'live','backupDirectory':str(backups),'legacyCmsPreserved':True}))
