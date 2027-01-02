"""Create self-contained synthetic SQLite data. Never reads a customer's Messages store."""
import sqlite3, pathlib, sys
from datetime import datetime, timezone
out = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/zb-imsg-qa-fixtures')
out.mkdir(parents=True, exist_ok=True)

def fresh(name):
    p=out/name
    if p.exists(): p.unlink()
    con=sqlite3.connect(p)
    con.executescript("""CREATE TABLE handle (ROWID INTEGER PRIMARY KEY,id TEXT);
CREATE TABLE chat (ROWID INTEGER PRIMARY KEY,chat_identifier TEXT,display_name TEXT);
CREATE TABLE message (ROWID INTEGER PRIMARY KEY,text TEXT,date INTEGER,is_from_me INTEGER,handle_id INTEGER,service TEXT,attributedBody BLOB,cache_has_attachments INTEGER);
CREATE TABLE chat_message_join (chat_id INTEGER,message_id INTEGER);
CREATE TABLE chat_handle_join (chat_id INTEGER,handle_id INTEGER);
CREATE TABLE message_attachment_join (message_id INTEGER,attachment_id INTEGER);
INSERT INTO handle VALUES (1,'fixture@example.test');
INSERT INTO chat VALUES (1,'fixture@example.test','Fixture thread');
INSERT INTO chat_handle_join VALUES (1,1);""")
    return con

def date(day, nano=True):
    epoch=datetime(2001,1,1,tzinfo=timezone.utc)
    value=int((datetime(2026,1,day,tzinfo=timezone.utc)-epoch).total_seconds())
    return value*10**9 if nano else value

def insert(con, i, text, time, mine=0, blob=None, attachment=False):
    con.execute('INSERT INTO message VALUES (?,?,?,?,?,?,?,?)',(i,text,time,mine,0 if mine else 1,'iMessage',blob,0))
    con.execute('INSERT INTO chat_message_join VALUES (1,?)',(i,))
    if attachment: con.execute('INSERT INTO message_attachment_join VALUES (?,1)',(i,))
blob=bytes.fromhex('040b73747265616d747970656481e803840140848484124e5341747472696275746564537472696e67008484084e534f626a656374008592848484084e53537472696e67019484012b0c48656c6c6f2c20776f726c648684026949010c928484840c4e5344696374696f6e6172790094840169008686')
c=fresh('fixture.db');insert(c,1,'First fixture message',date(1,False));insert(c,2,None,date(2),1,blob);insert(c,3,None,date(3),attachment=True);insert(c,4,'Final fixture message',date(4));c.commit();c.close()
c=fresh('long-chat.db')
long='BEGIN LONG MESSAGE\n'+'\n'.join('Line %03d — a readable wrap test 123456789' % i for i in range(1,125))+'\n'+'linksegment'*180+'\nEND LONG MESSAGE'
insert(c,1,long,date(1),1);insert(c,2,'AFTER LONG MESSAGE',date(2));c.commit();c.close()
c=fresh('over-count.db')
for i in range(1,2002): insert(c,i,'unique needle' if i==2001 else 'ordinary row',date(1))
c.commit();c.close()
c=fresh('over-text.db')
for i in range(1,13):insert(c,i,'x'*95_000,date(1))
c.commit();c.close()
c=fresh('over-message.db');insert(c,1,'x'*100_001,date(1));c.commit();c.close()
c=fresh('wal-snapshot.db');c.commit();assert c.execute('PRAGMA journal_mode=WAL').fetchone()[0]=='wal';insert(c,1,'Standalone WAL-header snapshot',date(1));c.commit();c.execute('PRAGMA wal_checkpoint(TRUNCATE)');c.close()
p=out/'invalid-schema.db'
if p.exists():p.unlink()
c=sqlite3.connect(p);c.execute('CREATE TABLE unrelated (x)');c.commit();c.close()
with open(out/'over-file.db','wb') as oversized: oversized.truncate(50_000_001)
print(out)
