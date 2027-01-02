import initSqlJs, {type Database, type SqlValue} from 'sql.js';
import {decodeAttributedBody,sampleAttributedBody} from './imessageTypedstream';
import sqliteWasm from 'sql.js/dist/sql-wasm.wasm?url';

export const MAX_DATABASE_BYTES = 50_000_000;
export const MAX_EXPORT_MESSAGES = 2000;
export const MAX_EXPORT_TEXT = 1_000_000;
export const MAX_PDF_PAGES = 200;
export const IMESSAGE_PDF_DPI = 216;
export const MAX_COMPRESSED_PDF_BYTES = 50_000_000;
const APPLE_EPOCH_MS = Date.UTC(2001, 0, 1);
let sqlite: ReturnType<typeof initSqlJs> | undefined;

export interface ChatSummary {
  id: number; title: string; participants: string[]; count: number;
}
export interface ChatMessage {
  id: number; sentAt: string; fromMe: boolean; sender: string; service: string;
  text: string; unsupported: boolean; attachment: boolean; decoded: boolean;
}
export interface ChatFilters { start: string; end: string; search: string }
export interface ChatResults { total: number; messages: ChatMessage[] }
const rows = (db: Database, query: string, parameters: SqlValue[] = []) => {
  const stmt = db.prepare(query);
  try {
    stmt.bind(parameters);
    const result: Record<string, SqlValue>[] = [];
    while (stmt.step()) result.push(stmt.getAsObject());
    return result;
  } finally { stmt.free(); }
};
const columns = (db: Database, name: 'message' | 'chat' | 'chat_message_join' | 'handle' | 'chat_handle_join' | 'message_attachment_join') =>
  new Set(rows(db, `PRAGMA table_info("${name}")`).map(row => String(row.name)));
const str = (value: unknown) => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : 0;

function cleanText(value: SqlValue): string {
  return typeof value === 'string' ? value.replace(/\r\n?/g,'\n').replace(/\uFFFC/g,'[Object]').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'') : '';
}
function normalizedDateExpression() {
  // Apple stores seconds in older schemas and nanoseconds in modern ones.
  // A magnitude check also accepts common millisecond/microsecond exports.
  return '(CASE WHEN m.date IS NULL OR m.date = 0 THEN NULL WHEN ABS(m.date) >= 1e16 THEN CAST(m.date AS REAL)/1000000000 WHEN ABS(m.date) >= 1e13 THEN CAST(m.date AS REAL)/1000000 WHEN ABS(m.date) >= 1e10 THEN CAST(m.date AS REAL)/1000 ELSE CAST(m.date AS REAL) END)';
}
function displayDate(value: SqlValue) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Date unavailable';
  const time = new Date(APPLE_EPOCH_MS + value * 1000);
  if (!Number.isFinite(time.valueOf()) || time.getUTCFullYear() < 1970 || time.getUTCFullYear() > 2100) return 'Date unavailable';
  return time.toISOString().replace('T',' ').slice(0,19) + ' UTC';
}
export async function openChatDatabase(file: File): Promise<ChatDatabase> {
  if (file.size < 16 || file.size > MAX_DATABASE_BYTES) throw new Error('Select a SQLite chat.db file up to 50 MB. Larger files may exhaust browser memory.');
  const header = new Uint8Array(await file.slice(0,100).arrayBuffer());
  if (new TextDecoder().decode(header.subarray(0,16)) !== 'SQLite format 3\u0000') throw new Error('This is not a readable SQLite database. Select the extracted Messages chat.db file, not an iPhone backup archive, WAL file or encrypted backup.');
  if (!sqlite) sqlite = initSqlJs({ locateFile: () => sqliteWasm }).catch(err => { sqlite = undefined; throw err; });
  const SQL = await sqlite;
  const db = new SQL.Database(new Uint8Array(await file.arrayBuffer()));
  try { return new ChatDatabase(db, header[18] === 2 || header[19] === 2); } catch (error) { db.close(); throw error; }
}

export class ChatDatabase {
  private readonly messages: Set<string>;
  private readonly chats: Set<string>;
  private readonly handles: Set<string>;
  private readonly participants: Set<string>;
  private readonly attachments: Set<string>;
  constructor(private readonly db: Database, public readonly walMode = false) {
    // The source file is never modified; disable writes to the in-memory copy too.
    db.run('PRAGMA query_only = ON');
    db.run('PRAGMA trusted_schema = OFF');
    this.messages = columns(db,'message');
    this.chats = columns(db,'chat');
    const join = columns(db,'chat_message_join');
    if (!this.messages.has('date') || !this.messages.has('text') || !this.messages.has('is_from_me')
      || !this.chats.has('chat_identifier') || !join.has('chat_id') || !join.has('message_id')) {
      throw new Error('The database does not contain the expected Apple Messages tables. A complete, decrypted macOS chat.db snapshot is required.');
    }
    this.handles = columns(db,'handle');
    this.participants = columns(db,'chat_handle_join');
    this.attachments = columns(db,'message_attachment_join');
    db.create_function('imsg_decode',(value:unknown)=>decodeAttributedBody(value));
    db.create_function('imsg_contains',(value:unknown,needle:unknown)=>typeof value==='string'&&typeof needle==='string'&&value.toLowerCase().includes(needle.toLowerCase())?1:0);
  }
  close() { this.db.close(); }
  listChats(): { chats: ChatSummary[]; capped: boolean } {
    const names = this.chats.has('display_name') ? 'c.display_name' : "''";
    const list = rows(this.db, `SELECT c.ROWID id, c.chat_identifier identifier, ${names} display_name,
      COUNT(DISTINCT j.message_id) count, MAX(m.date) recent_date FROM chat c
      JOIN chat_message_join j ON j.chat_id = c.ROWID JOIN message m ON m.ROWID = j.message_id
      GROUP BY c.ROWID ORDER BY recent_date DESC, c.ROWID DESC LIMIT 1001`);
    const hasParticipants = this.handles.has('id') && this.participants.has('chat_id') && this.participants.has('handle_id');
    const handleLists = new Map<number,string[]>();
    if (hasParticipants) {
      for (const row of rows(this.db,`SELECT DISTINCT j.chat_id, h.id handle
        FROM chat_handle_join j JOIN handle h ON h.ROWID = j.handle_id
        WHERE j.chat_id IN (SELECT c.ROWID FROM chat c JOIN chat_message_join j ON j.chat_id=c.ROWID
          JOIN message m ON m.ROWID=j.message_id GROUP BY c.ROWID ORDER BY MAX(m.date) DESC,c.ROWID DESC LIMIT 1000)
        ORDER BY j.chat_id,h.id LIMIT 10000`)) {
        const id = number(row.chat_id), name = str(row.handle);
        if (name && (handleLists.get(id)?.length || 0) < 40) handleLists.set(id,[...(handleLists.get(id)||[]), name]);
      }
    }
    return { capped: list.length > 1000, chats: list.slice(0,1000).map(row => {
      const id = number(row.id), participants = handleLists.get(id) || [];
      const identifier = str(row.identifier);
      const title = str(row.display_name).trim() || (participants.length > 1 ? participants.join(', ') : identifier || participants[0] || `Conversation ${id}`);
      return { id, title, participants, count: number(row.count) };
    }) };
  }
  readMessages(chatId: number, filters: ChatFilters): ChatResults {
    const normalized = normalizedDateExpression();
    const where = ['j.chat_id = ?'];
    const args: SqlValue[] = [chatId];
    if (filters.start && filters.end && filters.start > filters.end) throw new Error('Start date must not be after end date.');
    for (const [key, op, extra] of [['start','>=',0],['end','<',86_400_000]] as const) {
      if (!filters[key]) continue;
      if (!/^\d{4}-\d\d-\d\d$/.test(filters[key])) throw new Error('Enter a valid calendar date.');
      const timestamp = Date.parse(filters[key]+'T00:00:00Z');
      if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0,10) !== filters[key]) throw new Error('Enter a valid calendar date.');
      where.push(`${normalized} ${op} ?`);
      args.push((timestamp + extra - APPLE_EPOCH_MS)/1000);
    }
    const decoded = this.messages.has('attributedBody') ? 'imsg_decode(SUBSTR(m.attributedBody,1,400001))' : 'NULL';
    const bodyText = "CASE WHEN m.text IS NOT NULL AND LENGTH(m.text)>0 THEN m.text ELSE "+decoded+" END";
    if (filters.search.trim()) {
      where.push(`imsg_contains(${bodyText}, ?) = 1`);
      args.push(filters.search.trim().slice(0,200));
    }
    const base = ` FROM chat_message_join j JOIN message m ON m.ROWID=j.message_id WHERE ${where.join(' AND ')}`;
    const total = number(rows(this.db,`SELECT COUNT(DISTINCT m.ROWID) count ${base}`, args)[0]?.count);
    if (total > MAX_EXPORT_MESSAGES) return { total, messages: [] };
    const canIdentify = this.messages.has('handle_id') && this.handles.has('id');
    const handle = canIdentify ? '(SELECT h.id FROM handle h WHERE h.ROWID=m.handle_id)' : "''";
    const service = this.messages.has('service') ? 'm.service' : "''";
    const body = this.messages.has('attributedBody') ? 'CASE WHEN m.attributedBody IS NOT NULL THEN 1 ELSE 0 END' : '0';
    const cache = this.messages.has('cache_has_attachments') ? 'COALESCE(m.cache_has_attachments,0)>0' : '0';
    const joinAttachment = this.attachments.has('message_id') ? 'EXISTS(SELECT 1 FROM message_attachment_join a WHERE a.message_id=m.ROWID)' : '0';
    const attachments = `CASE WHEN ${cache} OR ${joinAttachment} THEN 1 ELSE 0 END`;
    // Sort only row IDs (not message BLOBs or long strings); retrieve one row
    // at a time, enforcing cumulative text limits before storing the next row.
    const ids = rows(this.db, `SELECT DISTINCT m.ROWID id, ${normalized} time ${base}
      ORDER BY time IS NULL, time, id LIMIT ${MAX_EXPORT_MESSAGES}`, args);
    const stmt = this.db.prepare(`SELECT m.ROWID id, ${normalized} time,
      m.is_from_me sent, ${handle} handle, ${service} service,
      SUBSTR(${bodyText},1,100001) text, LENGTH(${bodyText}) text_length, ${body} body, ${attachments} attachments,
      CASE WHEN (m.text IS NULL OR LENGTH(m.text)=0) AND ${decoded} IS NOT NULL THEN 1 ELSE 0 END decoded
      FROM message m WHERE m.ROWID = ?`);
    let textLength = 0;
    const messages: ChatMessage[] = [];
    try {
      for (const {id} of ids) {
        stmt.bind([id]);
        if (!stmt.step()) throw new Error('A selected message could not be read.');
        const row = stmt.getAsObject();
        const text = cleanText(row.text);
        if (number(row.text_length) > 100000) throw new Error('A message exceeds the supported 100,000-character limit. Choose a smaller date range that excludes it.');
        textLength += text.length;
        if (textLength > MAX_EXPORT_TEXT) throw new Error('The selection contains too much text for a browser PDF. Choose a narrower date range.');
        const fromMe = number(row.sent) === 1, attachment = number(row.attachments) > 0 || (typeof row.text==='string'&&row.text.includes('\uFFFC'));
        messages.push({
          id: number(row.id), sentAt: displayDate(row.time), fromMe, sender: fromMe ? 'Me' : str(row.handle) || 'Unknown sender',
          service: str(row.service), text, unsupported: !text.trim() && number(row.body) > 0 && number(row.decoded)===0, attachment, decoded:number(row.decoded)===1,
        });
        stmt.reset();
      }
    } finally { stmt.free(); }
    return { total, messages };
  }
}

export function messageBody(message: ChatMessage): string {
  const parts: string[] = [];
  if (message.text.trim()) parts.push(message.text);
  else if (message.unsupported) parts.push('[Unsupported attributedBody format: text not decoded]');
  else if (!message.attachment) parts.push('[No plain text available]');
  if (message.attachment) parts.push('[Attachment not included]');
  return parts.join('\n');
}

export async function exportConversationPdf(chat: ChatSummary, messages: ChatMessage[], filters: ChatFilters, signal?: AbortSignal, progress?: (pages:number)=>void): Promise<{blob:Blob;pages:number}> {
  if (!messages.length) throw new Error('Select messages before exporting.');
  const { PDFDocument, PDFRawStream } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  // Canvas uses installed system fonts for Unicode; resulting PDF is image-based.
  const width = 1240, height = 1754, margin = 64, footer = 64;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width*IMESSAGE_PDF_DPI/150); canvas.height = Math.round(height*IMESSAGE_PDF_DPI/150);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.scale(canvas.width/width,canvas.height/height);
  let y = margin, pageNo = 0, retainedImageBytes = 0;
  const normal = '27px Arial, sans-serif', bold = 'bold 23px Arial, sans-serif';
  const segmenter = typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
  const graphemes = (value:string) => segmenter ? Array.from(segmenter.segment(value),s=>s.segment) : Array.from(value);
  const wrap = (value: string, maxWidth: number) => {
    const output: string[] = [];
    for (const paragraph of value.replace(/\t/g,'    ').split('\n')) {
      if (!paragraph) { output.push(''); continue; }
      let line = '';
      for (const word of paragraph.split(/(\s+)/u)) {
        if (!word) continue;
        if (ctx.measureText(line + word).width <= maxWidth) { line += word; continue; }
        if (line) output.push(line);
        line = '';
        if (ctx.measureText(word).width <= maxWidth) { line = word; continue; }
        // Break unspaced links or long strings without splitting surrogate pairs.
        for (const char of graphemes(word)) {
          if (line && ctx.measureText(line + char).width > maxWidth) { output.push(line); line = ''; }
          line += char;
        }
      }
      output.push(line);
    }
    return output.length ? output : [''];
  };
  const startPage = () => {
    signal?.throwIfAborted();
    if (++pageNo > MAX_PDF_PAGES) throw new Error('The conversation would exceed 200 PDF pages. Select a shorter date range.');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,width,height);
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = 'bold 34px Arial, sans-serif'; ctx.fillStyle = '#0f172a';
    const titleLines = wrap(chat.title, width - 2*margin);
    ctx.fillText(titleLines[0] + (titleLines.length > 1 ? '…' : ''), margin, margin, width - 2*margin);
    ctx.font = '21px Arial, sans-serif'; ctx.fillStyle = '#475569';
    ctx.fillText('Messages transcript • UTC • image-based copy', margin, margin+47);
    if (pageNo === 1) {
      const dates = `${filters.start || 'Any start'} — ${filters.end || 'Any end'}`;
      ctx.fillText(`${messages.length.toLocaleString('en-US')} messages • ${dates}${filters.search.trim() ? ' • text filter applied' : ''}`,margin,margin+77);
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.beginPath();ctx.moveTo(margin,margin+112);ctx.lineTo(width-margin,margin+112);ctx.stroke();
    y = margin + 138;
  };
  const finishPage = async () => {
    signal?.throwIfAborted();
    ctx.font = '20px Arial, sans-serif'; ctx.fillStyle = '#64748b'; ctx.textAlign = 'left';
    ctx.fillText('Zubware • local export • not an authenticated record',margin,height-footer+12);
    ctx.textAlign = 'right'; ctx.fillText(`Page ${pageNo}`,width-margin,height-footer+12);
    const imageBlob = await new Promise<Blob>((resolve,reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Unable to render PDF page.')), 'image/png'));
    const image = await pdf.embedPng(new Uint8Array(await imageBlob.arrayBuffer()));
    const page = pdf.addPage([595.28,841.89]);
    page.drawImage(image,{x:0,y:0,width:595.28,height:841.89});
    // PDFImage.embed releases its decoded pixel buffer after committing the
    // compressed object, rather than keeping all pages decoded until save().
    await image.embed();
    // Guard the actual compressed RGB stream bytes retained by the PDF
    // context too; eager embedding alone does not bound the saved PDF size.
    const imageStream=pdf.context.lookup(image.ref);
    if(!(imageStream instanceof PDFRawStream))throw new Error('Could not verify compressed PDF page size.');
    retainedImageBytes += imageStream.getContentsSize();
    if(retainedImageBytes>MAX_COMPRESSED_PDF_BYTES)throw new Error('The rendered PDF exceeds the 50 MB output memory budget. Select a shorter date range.');
    progress?.(pageNo);
    signal?.throwIfAborted();
  };
  startPage();
  for (const msg of messages) {
    signal?.throwIfAborted();
    ctx.font = normal;
    const bodyLines = wrap(messageBody(msg),width - 2*margin - 36);
    const header = `${msg.sender} • ${msg.sentAt}${msg.service ? ' • '+msg.service : ''}`;
    let index = 0;
    do {
      if (y + 110 > height-footer) { await finishPage(); startPage(); }
      ctx.font = bold; ctx.fillStyle = msg.fromMe ? '#1d4ed8' : '#334155';
      const headerLines = wrap(header + (index > 0 ? ' (continued)' : ''),width - 2*margin - 28);
      // Avoid truncating names/timestamps in regular messages; unusually long headers wrap.
      if (headerLines.length > 10) throw new Error('A sender identifier is too long to fit on a PDF page.');
      const safeHeaders = headerLines;
      if (y + safeHeaders.length*28 + 75 > height-footer) { await finishPage(); startPage(); }
      ctx.font = bold; ctx.fillStyle = msg.fromMe ? '#1d4ed8' : '#334155';
      for (const line of safeHeaders) { ctx.fillText(line,margin+18,y); y += 28; }
      y += 5; ctx.font = normal; ctx.fillStyle = '#0f172a';
      while (index < bodyLines.length && y + 37 <= height-footer-16) { ctx.fillText(bodyLines[index++],margin+18,y); y += 37; }
      y += 14;if(y<height-footer){ctx.strokeStyle = '#e2e8f0';ctx.beginPath();ctx.moveTo(margin,y);ctx.lineTo(width-margin,y);ctx.stroke();} y += 18;
      if (index < bodyLines.length) { await finishPage(); startPage(); }
    } while (index < bodyLines.length);
  }
  await finishPage();
  signal?.throwIfAborted();
  const bytes = await pdf.save();
  signal?.throwIfAborted();
  canvas.width=1;canvas.height=1;
  return {blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),pages:pageNo};
}

export async function createSampleChatFile(): Promise<File> {
  if (!sqlite) sqlite = initSqlJs({ locateFile: () => sqliteWasm }).catch(err => { sqlite = undefined; throw err; });
  const SQL = await sqlite;
  const db = new SQL.Database();
  try {
    db.run(`CREATE TABLE handle (ROWID INTEGER PRIMARY KEY, id TEXT);
      CREATE TABLE chat (ROWID INTEGER PRIMARY KEY, chat_identifier TEXT, display_name TEXT);
      CREATE TABLE message (ROWID INTEGER PRIMARY KEY, text TEXT, date INTEGER, is_from_me INTEGER, handle_id INTEGER, service TEXT, attributedBody BLOB, cache_has_attachments INTEGER);
      CREATE TABLE chat_message_join (chat_id INTEGER,message_id INTEGER);
      CREATE TABLE chat_handle_join (chat_id INTEGER,handle_id INTEGER);
      CREATE TABLE message_attachment_join (message_id INTEGER,attachment_id INTEGER);
      INSERT INTO handle VALUES (1,'jordan@example.test'),(2,'alex@example.test'),(3,'sam@example.test');
      INSERT INTO chat VALUES (1,'jordan@example.test','Jordan (sample)'),(2,'sample-group','Weekend plans (sample)'),(3,'sam@example.test','Sam (sample)');
      INSERT INTO chat_handle_join VALUES (1,1),(2,2),(2,3),(3,3);`);
    const messages = [
      [1,1,1,false,'Hey! Are we still meeting at 10 tomorrow?', '2026-07-11T14:30:00Z',0,0],
      [2,1,0,true,'Yes! I will bring the project notes. 📄', '2026-07-11T14:31:00Z',0,0],
      [3,1,1,false,'Perfect, see you there.', '2026-07-11T14:32:00Z',0,0],
      [4,1,0,true,'Thanks for joining today.\nI will send the updated schedule on Monday.', '2026-07-12T11:15:00Z',0,0],
      [5,1,1,false,'', '2026-07-12T11:20:00Z',1,0],
      [12,1,1,false,'', '2026-07-12T11:21:00Z',2,0],
      [6,2,2,false,'Could everyone meet by the station?', '2026-07-15T09:05:00Z',0,0],
      [7,2,3,false,'Yes, I will be there by 9:30.', '2026-07-15T09:06:00Z',0,0],
      [8,2,0,true,'Sounds good. नमस्ते!', '2026-07-15T09:07:00Z',0,0],
      [9,2,2,false,'', '2026-07-15T09:08:00Z',0,1],
      [10,3,3,false,'Here is the reminder: Friday at 2 PM.', '2026-07-16T13:00:00Z',0,0],
      [11,3,0,true,'Got it, thank you!', '2026-07-16T13:01:00Z',0,0],
    ] as const;
    for (const [id,chat,handle,fromMe,text,date,body,attachment] of messages) {
      const nanos = (Date.parse(date)-APPLE_EPOCH_MS)*1e6;
      db.run('INSERT INTO message VALUES (?,?,?,?,?,?,?,?)',[id,text || null,nanos,fromMe?1:0,handle,'iMessage',body===1?new Uint8Array([1,2,3]):body===2?sampleAttributedBody('Stored in attributedBody — example ☕'):null,0]);
      db.run('INSERT INTO chat_message_join VALUES (?,?)',[chat,id]);
      if(attachment)db.run('INSERT INTO message_attachment_join VALUES (?,?)',[id,1]);
    }
    return new File([new Uint8Array(db.export())],'sample-chat.db',{type:'application/x-sqlite3'});
  } finally { db.close(); }
}
