"""Fetch public Auckland Transport CC BY 4.0 features in NZTM metres.
See public/credits.txt for the individual dataset identifiers. No owner,
vessel name, number plate or customer information is collected.
"""
from common import *
from source import get
import sys,time

url='https://services2.arcgis.com/JkPEgZJGxhSjYOo0/arcgis/rest/services/'
layers={
 'lane':('OpenData_TransitLanes',0,'svl_type,corridor_name,operating_day,operating_hours,lane_start,lane_end'),
 'paid':('ParkingZone',3,'ZONEID'),
 'loading':('ParkingZone',1,'Type,TimeRestriction,OperationDay,OperationTime'),
 'mobility':('ParkingZone',2,'Status,MobilitySpaces,ParkingRestriction,ParkingTypeAngle,Location'),
 'meters':('ParkingService',0,'STREET,STATUS,MACHINETYPE'),
 'buspark':('ParkingService',3,'OBJECTID'),
 'taxi':('ParkingService',2,'OBJECTID'),
 'moor':('MooringLocations',0,'M_LENGTH,M_DEPTH'),
 'ferry':('FerryService',1,'ROUTENAME,ROUTENUMBER'),
 'terminal':('FerryService',0,'STOPCODE,STOPNAME,PARENTSTATION'),
 'rail':('TrainService',1,'ROUTENAME,ROUTENUMBER'),
 'station':('TrainService',0,'STOPCODE,STOPNAME,PARENTSTATION'),
 'adt':('TrafficService',0,'road_id,road_name,latest,adt,peaktraffic,pcbus,pcheavy'),
 'bus':('BusService',2,'ROUTENAME,ROUTENUMBER'),
 'school':('BusService',1,'STOPCODE,STOPNAME'),
 'stops':('BusService',0,'STOPCODE,STOPNAME,PARENTSTATION')
}
def download(root,name):
    service,number,fields=layers[name]
    place=root/'at'/name
    end=url+service+'/FeatureServer/'+str(number)+'/query'
    def obtain(**args):
        data=json.loads(get(end,params={'f':'json',**args}))
        if 'error' in data:raise ValueError((name,str(data['error'])[:240]))
        return data
    cursor=n=k=0
    while True:
        page=place/f'{k:04}.json.gz'
        if page.exists():
            data=json.loads(gzip.decompress(page.read_bytes()))
        else:
            data=obtain(where='OBJECTID>'+str(cursor),orderByFields='OBJECTID ASC',
                outFields=('OBJECTID,'+fields if fields!='OBJECTID' else fields),returnGeometry='true',
                resultRecordCount=200 if name in {'bus','rail'} else 1000,geometryPrecision=2,outSR=2193)
            store(gzip.compress(pack(data),compresslevel=4,mtime=0),page)
            time.sleep(.225)
        rows=data['features']
        if not rows:break
        assert rows[0]['attributes']['OBJECTID']>cursor
        cursor=rows[-1]['attributes']['OBJECTID']
        n+=len(rows);k+=1
        if not data.get('exceededTransferLimit'):break
    print(service,number,name,n,flush=True)
def records(root,name):
    for page in sorted((root/'at'/name).glob('*.json.gz')):
        d=json.loads(gzip.decompress(page.read_bytes()))
        for p in d['features']:
            if p.get('geometry'):yield p['attributes'],p['geometry']
def main(root):
    for name in sys.argv[2:] or layers:
        try:download(root,name)
        except Exception as ex:print('Retrieval failed',name,str(ex)[:120],flush=True)
if __name__=='__main__':main(Path(sys.argv[1]))
