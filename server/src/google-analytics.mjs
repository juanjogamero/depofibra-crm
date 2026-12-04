import { open } from 'node:fs/promises';
import { constants } from 'node:fs';

const SNAPSHOT = '/var/lib/depofibra-google/snapshot.json';
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_AGE = 36 * 60 * 60 * 1000;
const gaMetrics = ['activeUsers','sessions','screenPageViews','keyEvents'];
const gaDimensions = {
  date: gaMetrics,
  sessionDefaultChannelGroup: ['sessions','activeUsers','keyEvents'],
  landingPage: ['sessions','activeUsers','keyEvents'],
  deviceCategory: ['sessions','keyEvents'],
  country: ['sessions','keyEvents'],
  eventName: ['eventCount','activeUsers','keyEvents']
};
const gscMetrics = ['clicks','impressions','ctr','position'];
const gscDimensions = Object.fromEntries(['query','page','country','device','date'].map(d => [d,gscMetrics]));
function ensure(ok) { if (!ok) throw new Error('invalid_snapshot'); }
function date(value) {
  ensure(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
  const parsed = new Date(value);
  ensure(Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === value);
  return value;
}
function period(value) {
  const start = date(value?.start), end = date(value?.end);
  ensure(Date.parse(end)-Date.parse(start) === 27 * 86400000);
  ensure(typeof value.timezone === 'string' && value.timezone.length <= 100);
  new Intl.DateTimeFormat('es-ES', {timeZone:value.timezone});
  return {start,end,timezone:value.timezone};
}
function rows(value, metrics, dimension, maxRows) {
  ensure(Array.isArray(value) && value.length <= maxRows);
  return value.map(row => {
    ensure(row && typeof row === 'object' && !Array.isArray(row));
    const result = {};
    if (dimension) {
      ensure(typeof row.key === 'string' && row.key.length <= 4096);
      result.key = dimension === 'date' ? date(row.key) : row.key;
      if (dimension === 'page' || dimension === 'landingPage') result.key = result.key.split(/[?#]/,1)[0];
    }
    for (const metric of metrics) {
      ensure(typeof row[metric] === 'number' && Number.isFinite(row[metric]) && row[metric] >= 0);
      if (metric === 'ctr') ensure(row[metric] <= 1);
      result[metric] = row[metric];
    }
    return result;
  });
}
function report(raw, metrics, dimension, isGA) {
  if (dimension && raw?.status === 'unavailable') return {status:'unavailable',rows:[]};
  ensure(raw && (!dimension || raw.status === 'ok'));
  const r = {status:'ok',rows:rows(raw.rows,metrics,dimension,dimension?100:1)};
  if (isGA) {
    ensure(Number.isSafeInteger(raw.rowCount) && raw.rowCount >= r.rows.length);
    r.rowCount = raw.rowCount;
    r.thresholded = raw.thresholded === true;
    r.dataLossFromOtherRow = raw.dataLossFromOtherRow === true;
  } else {
    ensure(raw.rowLimit === 100);
    r.rowLimit = 100;
    r.aggregation = ['auto','byPage','byProperty'].includes(raw.aggregation) ? raw.aggregation : null;
  }
  return r;
}
function source(raw, property, metrics, dimensions, isGA) {
  ensure(raw?.property === property);
  const breakdowns = {};
  for (const [dimension, measures] of Object.entries(dimensions)) {
    breakdowns[dimension] = report(raw.breakdowns?.[dimension],measures,dimension,isGA);
  }
  return {property,period:period(raw.period),totals:report(raw.totals,metrics,null,isGA),breakdowns};
}
export function normalizeGoogleSnapshot(raw, now = Date.now()) {
  ensure(raw?.schemaVersion === 1 && ['ok','partial'].includes(raw.status));
  ensure(typeof raw.syncedAt === 'string' && raw.syncedAt.length <= 40);
  const synced = Date.parse(raw.syncedAt);
  ensure(Number.isFinite(synced) && synced <= now+5*60*1000);
  const ga4 = source(raw.ga4,'517173374',gaMetrics,gaDimensions,true);
  const gsc = source(raw.gsc,'sc-domain:depofibra.com',gscMetrics,gscDimensions,false);
  const partial = [ga4,gsc].some(s => Object.values(s.breakdowns).some(r => r.status === 'unavailable'));
  return {schemaVersion:1,syncedAt:new Date(synced).toISOString(),
    status:partial || raw.status === 'partial' ? 'partial' : 'ok',
    stale:now-synced > MAX_AGE,ga4,gsc};
}
export async function readGoogleSnapshot() {
  const file = await open(SNAPSHOT,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    ensure(stat.isFile() && stat.size > 0 && stat.size <= MAX_BYTES);
    const buffer = Buffer.alloc(stat.size+1);
    let offset = 0;
    while (offset < buffer.length) {
      const {bytesRead} = await file.read(buffer,offset,buffer.length-offset,offset);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    ensure(offset === stat.size);
    return normalizeGoogleSnapshot(JSON.parse(buffer.subarray(0,offset).toString('utf8')));
  } finally { await file.close(); }
}
