"""Check, stage, install or undo a residential width archive.

The check and stage commands never write to the city cache or the viewer.
Run this command in its own process. Staging uses reprofile.update on
copies of the affected sheets. Keep the staging folder until the revised
network has been inspected. Install and restore verify every file first.

    python roadwidth_patch.py check   CACHE PATCH.npz
    python roadwidth_patch.py stage   CACHE REVIEW --patch PATCH.npz
    python roadwidth_patch.py install CACHE REVIEW
    python roadwidth_patch.py restore CACHE REVIEW

Use --packed DIR to select a different Auckland-data folder. The review
directory holds byte-for-byte backups plus the revised files. Standalone
HTML bundles must be generated separately after install or restore.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import tempfile
import time
from pathlib import Path

import numpy as np

import reprofile
from common import tag
from pack import DEST, decode
from roadbed import widths
from roadwidth import apply, patch


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def plan(root, packed, source):
    rows, keys = patch(source)
    if apply(widths(root).copy(), source) != len(rows):
        raise ValueError('Expected unmodified baseline widths')
    old = {int(fid):(int(w),int(flags)) for fid,w,_,flags,_,_ in rows}
    seen, sheets = set(), {}
    for key in keys:
        path = packed / 'sheets' / (tag(key) + '.js')
        if not path.exists():
            continue
        obj = decode(path)[-1]
        changes = 0
        for r in obj['r']:
            if r[0] not in old:
                continue
            if (r[2],r[4]) != old[r[0]]:
                raise ValueError(f'Packed width or flags disagree on {path.name}, way {r[0]}')
            seen.add(r[0])
            changes += 1
        if changes:
            sheets[key] = changes
    print(len(rows),'changes,',len(seen),'ways in packed sheets,',
          sum(sheets.values()),'records in',len(sheets),'sheets', flush=True)
    return sheets


def stage(root, packed, source, folder):
    sheets = plan(root,packed,source)
    before, after = folder/'before', folder/'after'
    folder.mkdir(parents=True,exist_ok=False)
    for base in (before,after):
        (base/'sheets').mkdir(parents=True)
    files = {}
    def remember(name):
        files[name] = [digest(before/name), digest(after/name)]
        if files[name][0] == files[name][1]:
            raise ValueError('No change on ' + name)

    # roadbed.detail and reprofile use the same in-process cache. Restore it
    # and the destination even if rebuilding a sheet raises an exception.
    old_dest = reprofile.DEST
    tags = widths(root)
    baseline = tags.copy()
    t = time.monotonic()
    try:
        if not apply(tags,source):
            raise ValueError('Empty patch')
        shutil.copyfile(root/'widths.npy', before/'widths.npy')
        data = np.load(before/'widths.npy', allow_pickle=False)
        data[:,1] = [tags[int(fid)][0] for fid in data[:,0]]
        np.save(after/'widths.npy',data)
        remember('widths.npy')

        reprofile.DEST = after
        for i,(key, expected) in enumerate(sheets.items(),1):
            name = 'sheets/' + tag(key) + '.js'
            shutil.copyfile(packed/name,before/name)
            shutil.copyfile(before/name,after/name)
            count = reprofile.update(root,key)
            if count != expected:
                raise ValueError(f'Unexpected number of changes on {name}, {count} vs {expected}')
            remember(name)
            if i == 1 or i % 100 == 0 or i == len(sheets):
                print(f'Staged {i}/{len(sheets)} in {time.monotonic()-t:.1f}s',flush=True)
    finally:
        reprofile.DEST = old_dest
        tags.clear()
        tags.update(baseline)
    manifest = {'schema':'AKRW1','patch':digest(source),'files':files}
    (folder/'manifest.json').write_text(json.dumps(manifest,indent=1)+'\n')


def replace(path, source, expected):
    """Replace one verified file atomically on the destination volume."""
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as file:
        tmp = Path(file.name)
    try:
        shutil.copyfile(source,tmp)
        if digest(tmp) != expected:
            raise ValueError(f'Bad staged copy of {path}')
        shutil.copymode(path,tmp)
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)


def switch(root, packed, folder, install):
    manifest = json.loads((folder/'manifest.json').read_bytes())
    files = manifest['files']
    if manifest['schema'] != 'AKRW1' or 'widths.npy' not in files:
        raise ValueError('Incorrect staging manifest')
    pending = []
    idx = int(install)
    for name, hashes in files.items():
        if name == 'widths.npy':
            target = root/name
        elif re.fullmatch(r'sheets/-?\d+_-?\d+\.js',name):
            target = packed/name
        else:
            raise ValueError(f'Unexpected file in manifest: {name}')
        copies = [folder/'before'/name, folder/'after'/name]
        if [digest(path) for path in copies] != hashes:
            raise ValueError(f'Damaged staged file: {name}')
        current = digest(target)
        if current not in hashes:
            raise ValueError(f'Changed independently since staging: {target}')
        if current != hashes[idx]:
            pending.append((target, copies, hashes))
    # A partially applied operation can also be resumed after a process
    # failure. Only the two reviewed versions of each file are accepted.
    done = []
    try:
        for target, copies, hashes in pending:
            if digest(target) != hashes[1-idx]:
                raise ValueError(f'Changed while installing: {target}')
            replace(target, copies[idx], hashes[idx])
            done.append((target,copies,hashes))
    except BaseException:
        for target, copies, hashes in reversed(done):
            if digest(target) == hashes[idx]:
                replace(target, copies[1-idx], hashes[1-idx])
        raise
    print('Installed' if install else 'Restored',len(done),'files')


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('action', choices=('check','stage','install','restore'))
    cli.add_argument('root', type=Path)
    cli.add_argument('path', type=Path, help='Archive for check, review directory for other actions')
    cli.add_argument('--packed',type=Path,default=DEST)
    cli.add_argument('--patch',type=Path,help='Input archive for stage')
    args = cli.parse_args()
    if args.action == 'check':
        plan(args.root,args.packed,args.path)
    elif args.action == 'stage':
        if not args.patch:
            cli.error('stage requires --patch PATCH.npz')
        stage(args.root,args.packed,args.patch,args.path)
    else:
        switch(args.root,args.packed,args.path,args.action=='install')


if __name__ == '__main__':
    main()

