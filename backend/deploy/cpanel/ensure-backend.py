"""Run under flock from the account cron; preserve a single private backend process."""
import os, subprocess
from pathlib import Path
root=Path.home()/'ikonectt-backend'
backend=root/'app/backend'
shared=root/'shared'
pid_file=shared/'private-api.pid'
if pid_file.exists():
    pid=int(pid_file.read_text())
    try:
        os.kill(pid,0)
        if Path('/proc/'+str(pid)+'/cwd').resolve()!=backend.resolve():raise RuntimeError('Process ownership requires review')
        raise SystemExit(0)
    except ProcessLookupError:pass
node=Path.home()/'nodevenv/ikonectt-backend/app/backend/22/bin/node'
# Cron can omit /usr/bin, preventing Prisma from detecting the installed OpenSSL.
# Keep runtime detection identical to an interactive SSH launch.
environment=os.environ.copy()
environment['PATH']=str(node.parent)+':/usr/local/bin:/usr/bin:/bin'
log=open(str(shared/'private-api.log'),'ab')
process=subprocess.Popen([str(node),'dist/backend/src/main.js'],cwd=str(backend),env=environment,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
pid_file.write_text(str(process.pid));os.chmod(str(pid_file),0o600)
