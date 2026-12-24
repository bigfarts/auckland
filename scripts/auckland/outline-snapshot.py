"""Cache the Auckland part of the LINZ NZ Building Outlines layer for shape QA.

The active building ID is distinct from ArcGIS's paging OBJECTID. The
capture date matters when comparing it to the independent 2024 elevation.
Only the offline comparison reads the compressed responses.
"""
import argparse
import gzip
import json
from pathlib import Path
import time

import requests

LAYER = 'https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0'
AREA = "territorial_authority='Auckland'"
FIELDS = 'OBJECTID,building_id,capture_source_id,capture_source_to,last_modified'
PAGE = 2000


def fetch(client, path='', **opts):
    for attempt in range(6):
        try:
            response = client.get(LAYER + path, params=dict(f='json', **opts), timeout=(20, 90))
            response.raise_for_status()
            result = response.json()
            if 'error' in result:
                raise ValueError(result['error'])
            return result
        except (requests.RequestException, ValueError):
            if attempt == 5:
                raise
            time.sleep(2 ** (attempt + 1))


def download(out):
    client = requests.Session()
    client.headers.update({'User-Agent': 'AucklandWalk/1.0 geometry-audit'})
    revision = fetch(client)['editingInfo']['dataLastEditDate']
    count = fetch(client, '/query', where=AREA, returnCountOnly='true')['count']
    metadata = dict(count=count, revision=revision, area=AREA, page=PAGE, fields=FIELDS)
    out.mkdir(parents=True, exist_ok=True)
    manifest = out / 'snapshot.json'
    if manifest.exists() and json.loads(manifest.read_text()) != metadata:
        raise ValueError('Snapshot changed. Use an empty directory for the new release.')
    manifest.write_text(json.dumps(metadata, indent=2) + '\n')
    cursor = pages = total = 0
    while total < count:
        path = out / f'{pages:04d}.json.gz'
        if path.exists():
            with gzip.open(path) as file:
                records = json.load(file)
        else:
            batch = fetch(client, '/query', where=AREA + f' AND OBJECTID>{cursor}',
                          outFields=FIELDS, orderByFields='OBJECTID ASC', outSR=2193,
                          resultRecordCount=PAGE, returnGeometry='true', geometryPrecision=2)
            records = batch['features']
            if not records:
                raise ValueError(f'Empty page at {cursor}')
            tmp = path.with_suffix('.tmp')
            with gzip.open(tmp, 'wt', compresslevel=3) as file:
                json.dump(records, file, separators=(',', ':'))
            tmp.replace(path)
            time.sleep(.26)
        for feature in records:
            oid = feature['attributes']['OBJECTID']
            if oid <= cursor:
                raise ValueError(f'Repeated or unsorted record {oid} at {path}')
            cursor = oid
        pages += 1
        total += len(records)
        if pages <= 3 or pages % 10 == 0 or total >= count:
            print(pages, total, count, cursor, flush=True)
    latest = fetch(client)['editingInfo']['dataLastEditDate']
    if total != count or latest != revision:
        raise ValueError('Outlines changed while downloading. Use an empty directory to retry.')
    print('Complete', metadata, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    download(parser.parse_args().output)
