#!/usr/bin/env python3
"""Read-only Google analytics snapshot. No HTTP listener, no database writes."""
import base64
import datetime as dt
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

EMAIL = "depofibra-analytics@depofibra-crm-516611.iam.gserviceaccount.com"
GA_PROPERTY = "517173374"
GSC_PROPERTY = "sc-domain:depofibra.com"
TOKEN_URL = "https://oauth2.googleapis.com/token"
GA_URL = "https://analyticsdata.googleapis.com/v1beta/properties/" + GA_PROPERTY + ":runReport"
GSC_BASE = "https://www.googleapis.com/webmasters/v3/sites"
DEST = Path("/var/lib/depofibra-google/snapshot.json")
LIMIT = 100
PERIODS = (30, 90, 180, 365)
MAX_BYTES = 4 * 1024 * 1024

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

def b64(value):
    return base64.urlsafe_b64encode(value).rstrip(b"=")

def request(url, payload=None, token=None):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None
    if isinstance(payload, dict):
        data = json.dumps(payload, allow_nan=False).encode()
        headers["Content-Type"] = "application/json"
    elif payload is not None:
        data = payload
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=data, headers=headers)
    with OPENER.open(req, timeout=30) as response:
        raw = response.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("response_too_large")
    return json.loads(raw)

def token_for_key(key):
    now = int(time.time())
    header = {"alg": "RS256", "typ": "JWT"}
    claims = {
        "iss": EMAIL,
        "scope": "https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly",
        "aud": TOKEN_URL,
        "iat": now,
        "exp": now + 3600,
    }
    message = b64(json.dumps(header).encode()) + b"." + b64(json.dumps(claims).encode())
    signature = subprocess.check_output(
        ["/usr/bin/openssl", "dgst", "-sha256", "-sign", str(key)],
        input=message, stderr=subprocess.DEVNULL, timeout=10,
    )
    assertion = (message + b"." + b64(signature)).decode()
    data = urllib.parse.urlencode({
        "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
        "assertion": assertion,
    }).encode()
    return request(TOKEN_URL, data)["access_token"]

def interval(now, zone, delay, days=28):
    end = now.astimezone(ZoneInfo(zone)).date() - dt.timedelta(days=delay)
    return {"start": str(end - dt.timedelta(days=days - 1)), "end": str(end), "timezone": zone}

def number(value):
    result = float(value)
    if not math.isfinite(result) or result < 0:
        raise ValueError("invalid_metric")
    return int(result) if result.is_integer() else result

def ga_rows(raw, dimension, metrics):
    if [m["name"] for m in raw.get("metricHeaders", [])] != metrics:
        raise ValueError("unexpected_ga_metrics")
    if dimension and [d["name"] for d in raw.get("dimensionHeaders", [])] != [dimension]:
        raise ValueError("unexpected_ga_dimension")
    rows = []
    for row in raw.get("rows", []):
        values = row["metricValues"]
        if len(values) != len(metrics):
            raise ValueError("invalid_ga_row")
        obj = {name: number(value["value"]) for name, value in zip(metrics, values)}
        if dimension:
            key = row["dimensionValues"][0]["value"]
            # Landing page excludes query string; never persist query parameters.
            if dimension == "landingPage":
                key = key.split("?", 1)[0].split("#", 1)[0]
            if dimension == "date" and len(key) == 8 and key.isdigit():
                key = key[:4] + "-" + key[4:6] + "-" + key[6:]
            obj["key"] = key
        rows.append(obj)
    meta = raw.get("metadata", {})
    return {"rows": rows, "rowCount": raw.get("rowCount", len(rows)),
            "thresholded": bool(meta.get("subjectToThresholding", False)),
            "dataLossFromOtherRow": bool(meta.get("dataLossFromOtherRow", False))}

def report_limit(period, dimension):
    if dimension == "date":
        days = (dt.date.fromisoformat(period["end"]) - dt.date.fromisoformat(period["start"])).days + 1
        return max(LIMIT, days)
    return LIMIT

def ga_report(token, period, dimension, metrics):
    body = {"dateRanges": [{"startDate": period["start"], "endDate": period["end"]}],
            "metrics": [{"name": name} for name in metrics], "limit": str(report_limit(period, dimension))}
    if dimension:
        body["dimensions"] = [{"name": dimension}]
        body["orderBys"] = ([{"dimension": {"dimensionName": "date"}}] if dimension == "date"
                           else [{"metric": {"metricName": metrics[0]}, "desc": True}])
    raw = request(GA_URL, body, token)
    return ga_rows(raw, dimension, metrics), raw.get("metadata", {}).get("timeZone")

def gsc_rows(raw, dimension, limit=LIMIT):
    rows = []
    for row in raw.get("rows", []):
        item = {name: number(row[name]) for name in ("clicks", "impressions", "ctr", "position")}
        if dimension:
            key = row["keys"][0]
            if dimension == "page":
                parts = urllib.parse.urlsplit(key)
                key = urllib.parse.urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))
            item["key"] = key
        rows.append(item)
    return {"rows": rows, "rowLimit": limit, "aggregation": raw.get("responseAggregationType")}

def gsc_report(token, period, dimension):
    body = {"startDate": period["start"], "endDate": period["end"], "type": "web",
            "dataState": "final", "rowLimit": report_limit(period, dimension)}
    if dimension:
        body["dimensions"] = [dimension]
    url = GSC_BASE + "/" + urllib.parse.quote(GSC_PROPERTY, safe="") + "/searchAnalytics/query"
    return gsc_rows(request(url, body, token), dimension, body["rowLimit"])

def optional_report(fn, label, failures):
    try:
        report = fn()
        return {"status": "ok", **report}
    except (urllib.error.URLError, ValueError, KeyError, TypeError, IndexError, TimeoutError) as exc:
        # Never log HTTP bodies, tokens, queries or response content.
        code = str(exc.code) if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
        failures.append(label)
        print("REPORT_UNAVAILABLE", label, code, flush=True)
        return {"status": "unavailable", "rows": []}

def collect_period(token, now, days, ga_zone="Europe/Madrid"):
    ga_period = interval(now, ga_zone, 1, days)
    gsc_period = interval(now, "America/Los_Angeles", 3, days)
    metrics = ["activeUsers", "sessions", "screenPageViews", "keyEvents"]
    totals, actual_zone = ga_report(token, ga_period, None, metrics)
    if actual_zone and actual_zone != ga_period["timezone"]:
        ga_period = interval(now, actual_zone, 1, days)
        totals, _ = ga_report(token, ga_period, None, metrics)
    gtotals = gsc_report(token, gsc_period, None)
    failures = []
    ga = {"property": GA_PROPERTY, "period": ga_period, "totals": totals, "breakdowns": {}}
    for dimension, measures in [
        ("date", metrics),
        ("sessionDefaultChannelGroup", ["sessions", "activeUsers", "keyEvents"]),
        ("landingPage", ["sessions", "activeUsers", "keyEvents"]),
        ("deviceCategory", ["sessions", "keyEvents"]),
        ("country", ["sessions", "keyEvents"]),
        ("eventName", ["eventCount", "activeUsers", "keyEvents"]),
    ]:
        ga["breakdowns"][dimension] = optional_report(
            lambda: ga_report(token, ga_period, dimension, measures)[0], f"ga4.{days}." + dimension, failures)
    gsc = {"property": GSC_PROPERTY, "period": gsc_period, "totals": gtotals, "breakdowns": {}}
    for dimension in ["query", "page", "country", "device", "date"]:
        gsc["breakdowns"][dimension] = optional_report(
            lambda: gsc_report(token, gsc_period, dimension), f"gsc.{days}." + dimension, failures)
    return {"status": "partial" if failures else "ok", "ga4": ga, "gsc": gsc}

def sync():
    key = Path(os.environ["CREDENTIALS_DIRECTORY"]) / "google-key"
    now = dt.datetime.now(dt.timezone.utc)
    token = token_for_key(key)
    authorized = request(GSC_BASE, token=token).get("siteEntry", [])
    if not any(x.get("siteUrl") == GSC_PROPERTY and x.get("permissionLevel") != "siteUnverifiedUser" for x in authorized):
        raise ValueError("gsc_property_not_authorized")
    # Keep the original 28-day report so an older API/frontend remains compatible.
    legacy = collect_period(token, now, 28)
    zone = legacy["ga4"]["period"]["timezone"]
    periods = {str(days): collect_period(token, now, days, zone) for days in PERIODS}
    snapshot = {"schemaVersion": 1, "syncedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
                **legacy, "periods": periods}
    # All required windows are fetched directly. No summation of unique users or averaged CTR/position.
    serialized = json.dumps(snapshot, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n"
    if len(serialized.encode("utf-8")) > MAX_BYTES:
        raise ValueError("snapshot_too_large")
    failures = legacy["status"] == "partial" or any(p["status"] == "partial" for p in periods.values())
    # Atomic replacement; retain previous file on fatal error. API group only reads snapshot.
    fd, temp = tempfile.mkstemp(prefix=".snapshot-", dir=DEST.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            os.fchmod(file.fileno(), 0o640)
            file.write(serialized)
            file.flush()
            os.fsync(file.fileno())
        os.replace(temp, DEST)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)
    print("GOOGLE_SNAPSHOT_" + ("PARTIAL" if failures else "OK"), flush=True)

def self_test():
    assert interval(dt.datetime(2026, 12, 4, 9, tzinfo=dt.timezone.utc), "Europe/Madrid", 1)["start"] == "2026-11-06"
    assert interval(dt.datetime(2026, 12, 4, 9, tzinfo=dt.timezone.utc), "America/Los_Angeles", 3)["end"] == "2026-12-01"
    raw = {"metricHeaders": [{"name": "sessions"}], "dimensionHeaders": [{"name": "date"}],
           "rows": [{"dimensionValues": [{"value": "20261201"}], "metricValues": [{"value": "7"}]}]}
    assert ga_rows(raw, "date", ["sessions"])["rows"] == [{"key": "2026-12-01", "sessions": 7}]
    sample = {"rows": [{"keys": ["https://depofibra.com/x?private=1"], "clicks": 2,
                       "impressions": 100, "ctr": 0.02, "position": 11.5}]}
    assert gsc_rows(sample, "page")["rows"][0]["key"] == "https://depofibra.com/x"
    try:
        number("NaN")
    except ValueError:
        pass
    else:
        raise AssertionError("invalid number accepted")
    now = dt.datetime(2026, 12, 4, 9, tzinfo=dt.timezone.utc)
    for days in PERIODS:
        p = interval(now, "Europe/Madrid", 1, days)
        assert (dt.date.fromisoformat(p["end"]) - dt.date.fromisoformat(p["start"])).days + 1 == days
        assert report_limit(p, "date") >= days and report_limit(p, "query") == LIMIT
    assert interval(now, "America/Los_Angeles", 3, 180)["end"] == "2026-12-01"
    print("GOOGLE_SYNC_SELF_TEST_OK")

if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
    elif not sys.argv[1:]:
        try:
            sync()
        except Exception as exc:
            code = str(exc.code) if isinstance(exc, urllib.error.HTTPError) else type(exc).__name__
            print("GOOGLE_SYNC_FAILED", code, file=sys.stderr)
            sys.exit(1)
    else:
        sys.exit(2)
