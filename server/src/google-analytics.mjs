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
function period(value, days = 28) {
  const start = date(value?.start), end = date(value?.end);
  ensure(Date.parse(end)-Date.parse(start) === (days-1) * 86400000);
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
function report(raw, metrics, dimension, isGA, days = 28) {
  if (dimension && raw?.status === 'unavailable') return {status:'unavailable',rows:[]};
  ensure(raw && (!dimension || raw.status === 'ok'));
  const limit = dimension === 'date' ? Math.max(100, days) : 100;
  const r = {status:'ok',rows:rows(raw.rows,metrics,dimension,dimension?limit:1)};
  if (isGA) {
    ensure(Number.isSafeInteger(raw.rowCount) && raw.rowCount >= r.rows.length);
    r.rowCount = raw.rowCount;
    r.thresholded = raw.thresholded === true;
    r.dataLossFromOtherRow = raw.dataLossFromOtherRow === true;
  } else {
    ensure(raw.rowLimit === limit);
    r.rowLimit = limit;
    r.aggregation = ['auto','byPage','byProperty'].includes(raw.aggregation) ? raw.aggregation : null;
  }
  return r;
}
function source(raw, property, metrics, dimensions, isGA, days = 28) {
  ensure(raw?.property === property);
  const window = period(raw.period, days);
  const breakdowns = {};
  for (const [dimension, measures] of Object.entries(dimensions)) {
    breakdowns[dimension] = report(raw.breakdowns?.[dimension],measures,dimension,isGA,days);
    if (dimension === 'date') {
      const keys = breakdowns[dimension].rows.map(row => row.key);
      ensure(keys.every(key => key >= window.start && key <= window.end) && new Set(keys).size === keys.length);
      breakdowns[dimension].rows.sort((a,b) => a.key.localeCompare(b.key));
    }
  }
  return {property,period:window,totals:report(raw.totals,metrics,null,isGA,days),breakdowns};
}
export function normalizeGoogleSnapshot(raw, now = Date.now()) {
  ensure(raw?.schemaVersion === 1 && ['ok','partial'].includes(raw.status));
  ensure(typeof raw.syncedAt === 'string' && raw.syncedAt.length <= 40);
  const synced = Date.parse(raw.syncedAt);
  ensure(Number.isFinite(synced) && synced <= now+5*60*1000);
  const normalizeWindow = (window,days) => {
    ensure(window && ['ok','partial'].includes(window.status));
    const ga4 = source(window.ga4,'517173374',gaMetrics,gaDimensions,true,days);
    const gsc = source(window.gsc,'sc-domain:depofibra.com',gscMetrics,gscDimensions,false,days);
    const partial = [ga4,gsc].some(s => Object.values(s.breakdowns).some(r => r.status === 'unavailable'));
    return {status:partial || window.status === 'partial' ? 'partial' : 'ok',ga4,gsc};
  };
  const legacy = normalizeWindow(raw,28);
  const result = {schemaVersion:1,syncedAt:new Date(synced).toISOString(),
    stale:now-synced > MAX_AGE,...legacy};
  // Legacy snapshots remain readable. Extended windows are validated independently.
  if (raw.periods !== undefined) {
    ensure(raw.periods && typeof raw.periods === 'object' && !Array.isArray(raw.periods));
    const supported = ['30','90','180','365'];
    ensure(Object.keys(raw.periods).length === supported.length);
    result.periods = Object.fromEntries(supported.map(key => {
      const window = normalizeWindow(raw.periods[key],Number(key));
      ensure(window.ga4.period.end === legacy.ga4.period.end && window.gsc.period.end === legacy.gsc.period.end);
      ensure(window.ga4.period.timezone === legacy.ga4.period.timezone && window.gsc.period.timezone === legacy.gsc.period.timezone);
      return [key,window];
    }));
  }
  return result;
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
