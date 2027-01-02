"""Generate reproducible fictional KMZ, and malicious/malformed test fixtures.
No geographic user data; the tiny PNG is a real 1×1 generated image.
"""
import base64, struct, zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/resources/kmz-checker-demo'
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ZsAAAAASUVORK5CYII=')
KML='''<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Fictional map inspection</name>
<Style id="marker"><IconStyle><Icon><href>images/pin.png</href></Icon></IconStyle></Style>
<Placemark><name>Fictional survey point</name><styleUrl>#marker</styleUrl>
<description><![CDATA[<img src="images/missing.png"><img src="Images/pin.png"><a href="files/report.txt">Field report</a><img src="https://example.invalid/kmz-test.png"><img src="file:///C:/survey/private.jpg"><script src="https://example.invalid/kmz-script.js"></script>]]></description><Point><coordinates>0,0</coordinates></Point></Placemark>
<GroundOverlay><name>Empty overlay test</name><Icon><href>images/empty.png</href></Icon></GroundOverlay>
<Placemark><styleUrl>#notDefined</styleUrl><Model><Link><href>models/missing.dae</href></Link><ResourceMap><Alias><sourceHref>model-texture.png</sourceHref><targetHref>images/pin.png</targetHref></Alias></ResourceMap></Model></Placemark>
<NetworkLink><Link><href>maps/detail.kml</href></Link></NetworkLink>
</Document></kml>'''
DETAIL='''<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Style id="detail"><IconStyle><Icon><href>../images/pin.png</href></Icon></IconStyle></Style><Placemark><styleUrl>../doc.kml#marker</styleUrl></Placemark></Document></kml>'''
def package(path, entries, compress=zipfile.ZIP_DEFLATED):
 with zipfile.ZipFile(path,'w') as z:
  for name,data in entries:
   info=zipfile.ZipInfo(name,(2020,1,1,0,0,0)); info.compress_type=compress
   z.writestr(info,data)
def sample():
 OUT.mkdir(parents=True,exist_ok=True)
 package(OUT/'sample.kmz',[('doc.kml',KML),('maps/detail.kml',DETAIL),('images/pin.png',PNG),('images/empty.png',b''),('files/report.txt','Synthetic field report.')])
def bad(out):
 out.mkdir(parents=True,exist_ok=True)
 (out/'invalid.kmz').write_bytes(b'not a zip')
 package(out/'traversal.kmz',[('doc.kml',KML),('../escape.png',PNG)])
 package(out/'duplicate.kmz',[('doc.kml',KML),('doc.kml',DETAIL)])
 package(out/'entity.kmz',[('doc.kml','<!DOCTYPE kml [ <!ENTITY ex SYSTEM "https://example.invalid/test"> ]><kml>&ex;</kml>')])
 package(out/'crc.kmz',[('doc.kml',KML)],zipfile.ZIP_STORED)
 p=out/'crc.kmz';b=bytearray(p.read_bytes());i=b.find(b'Fictional map inspection');b[i]=ord('f');p.write_bytes(b)
 package(out/'oversize.kmz',[('doc.kml','<kml>'+('x'*(8*1024*1024))+'</kml>')])
 package(out/'false-size.kmz',[('doc.kml',KML)])
 p=out/'false-size.kmz';b=bytearray(p.read_bytes());p0=b.find(b'PK\x01\x02');struct.pack_into('<I',b,p0+24,1);struct.pack_into('<I',b,22,1);p.write_bytes(b)
 package(out/'case-collision.kmz',[('doc.kml','<kml><Document><Style id="a"/><Style id="a"/><styleUrl>#a</styleUrl><href>PICTURE.png</href><href>image%2Fpin.png</href><href>bad&#x9;path</href></Document></kml>'),('picture.png',PNG),('Picture.png',PNG)])
if __name__=='__main__':
 import sys
 sample()
 if len(sys.argv)>1:bad(Path(sys.argv[1]))
