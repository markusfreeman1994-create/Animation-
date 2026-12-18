"""Bundle the offline editor with lightweight launchers. Python 3, no dependencies."""
from pathlib import Path
import plistlib
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import runpy

root=Path(__file__).resolve().parent
runpy.run_path(str(root/'build.py'))
name='FPS-Animation-Studio'
html=(root/(name+'.html')).read_bytes()
out=root/'dist'
out.mkdir(exist_ok=True)
with ZipFile(out/(name+'-0.1.1.zip'),'w',compression=ZIP_DEFLATED) as z:
    for folder in ('src','tests','desktop'):
        for f in sorted((root/folder).iterdir()):
            if f.is_file() and not f.name.startswith('.'):
                z.write(f,name+'/'+folder+'/'+f.name)
    for path in ('README.md','build.py','package_desktop.py',name+'.html'):
        z.write(root/path,name+'/'+path)
    z.writestr(name+'/Windows.cmd',(root/'desktop'/'Windows.cmd').read_text().replace('\n','\r\n'))
    app=name+'/FPS Animation Studio.app/Contents/'
    info={'CFBundleName':'FPS Animation Studio','CFBundleDisplayName':'FPS Animation Studio',
          'CFBundleIdentifier':'studio.fpsanimation.pose','CFBundleVersion':'2','CFBundleShortVersionString':'0.1.1',
          'CFBundleExecutable':'Start','CFBundlePackageType':'APPL','NSHighResolutionCapable':True}
    z.writestr(app+'Info.plist',plistlib.dumps(info))
    launcher=ZipInfo(app+'MacOS/Start')
    launcher.create_system=3
    launcher.external_attr=0o100755 << 16
    z.writestr(launcher,(root/'desktop'/'mac-launcher').read_bytes())
    z.writestr(app+'Resources/'+name+'.html',html)
