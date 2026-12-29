"""Fills in App Store Connect: listing text, screenshots, subscriptions, free price, and attaches the build.
It never presses Submit. Safe to run again: it updates what is already there.
   python3 store/asc.py check | fill | build <number>
Needs ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 in the environment."""
import json, os, sys, time, hashlib, glob, urllib.request, urllib.error, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(HERE + '/listing.json')); BASE = os.environ.get('ASC_BASE', 'https://api.appstoreconnect.apple.com')
_t = [0, '']
def token():
    if time.time() > _t[0] - 60:
        import jwt; now = int(time.time()); _t[:] = [now + 900, jwt.encode({'iss': os.environ['ASC_ISSUER_ID'].strip(), 'iat': now, 'exp': now + 900, 'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'].strip() + '\n', algorithm='ES256', headers={'kid': os.environ['ASC_KEY_ID'].strip()})]
    return _t[1]
class ApiError(Exception): pass
def api(m, p, body=None):
    for n in range(5):
        r = urllib.request.Request(p if p.startswith('http') else BASE + p, method=m, data=json.dumps(body).encode() if body is not None else None, headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(r, timeout=60) as x: d = x.read(); return json.loads(d) if d else {}
        except urllib.error.HTTPError as e:
            t = e.read().decode(errors='replace')
            if e.code in (429, 500, 502, 503) and n < 4: time.sleep(5 * (n + 1)); continue
            try: msg = '; '.join(f"{x.get('title')}: {x.get('detail')}" for x in json.loads(t)['errors'])
            except Exception: msg = t[:300]
            raise ApiError(f'{m} {p.split("?")[0]} -> {e.code} {msg}')
q = lambda **k: '?' + urllib.parse.urlencode({a.replace('__', '[') + (']' if '__' in a else ''): b for a, b in k.items()})
rel = lambda t, i: {'data': {'type': t, 'id': i}}
def new(t, attrs=None, rels=None, v='v1', inc=None): return api('POST', f'/{v}/{t}', {'data': {'type': t, **({'attributes': attrs} if attrs else {}), 'relationships': rels or {}}, **({'included': inc} if inc else {})})['data']
def put(t, i, attrs=None, rels=None): return api('PATCH', f'/v1/{t}/{i}', {'data': {'type': t, 'id': i, **({'attributes': attrs} if attrs else {}), **({'relationships': rels} if rels else {})}})
problems = []
def step(name, f):
    try: r = f(); print('done ', name); return r
    except (ApiError, AssertionError) as e: problems.append(f'{name}: {e}'); print('PROBLEM', name, '|', e)
def upload(kind, rels, path):
    b = open(path, 'rb').read(); s = new(kind, {'fileName': os.path.basename(path), 'fileSize': len(b)}, rels)
    for o in s['attributes']['uploadOperations']:
        urllib.request.urlopen(urllib.request.Request(o['url'], method=o['method'], data=b[o['offset']:o['offset'] + o['length']], headers={h['name']: h['value'] for h in o['requestHeaders']}), timeout=120).read()
    put(kind, s['id'], {'uploaded': True, 'sourceFileChecksum': hashlib.md5(b).hexdigest()}); return s['id']
def the_app():
    a = api('GET', '/v1/apps' + q(filter__bundleId=L['bundleId']))['data']
    if not a: sys.exit(f"There is no app with bundle ID {L['bundleId']} in App Store Connect yet. Create it there first: Apps, +, New App.")
    return a[0]['id']
def version(app):
    vs = api('GET', f'/v1/apps/{app}/appStoreVersions' + q(filter__platform='IOS'))['data']
    for v in vs:
        if v['attributes'].get('appVersionState', v['attributes'].get('appStoreState')) in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'): return v['id']
    return new('appStoreVersions', {'platform': 'IOS', 'versionString': L['version']}, {'app': rel('apps', app)})['id']

def fill():
    app = the_app(); ver = version(app); some = lambda **k: {a: b for a, b in k.items() if b}
    step('version', lambda: put('appStoreVersions', ver, some(versionString=L['version'], copyright=L['copyright'], releaseType='AFTER_APPROVAL')))
    def words():
        for l in api('GET', f'/v1/appStoreVersions/{ver}/appStoreVersionLocalizations')['data']: put('appStoreVersionLocalizations', l['id'], some(description=L['description'], keywords=L['keywords'], promotionalText=L['promo'], supportUrl=L['supportUrl']))
    step('description and keywords', words)
    infos = api('GET', f'/v1/apps/{app}/appInfos')['data']; info = next((i for i in infos if i['attributes'].get('state', '') != 'READY_FOR_DISTRIBUTION'), infos[0])['id']
    def names():
        for l in api('GET', f'/v1/appInfos/{info}/appInfoLocalizations')['data']: put('appInfoLocalizations', l['id'], some(subtitle=L['subtitle'], privacyPolicyUrl=L['privacyUrl']))
    step('subtitle and privacy link', names)
    step('category', lambda: put('appInfos', info, rels={'primaryCategory': rel('appCategories', 'HEALTH_AND_FITNESS')}))
    step('content rights', lambda: put('apps', app, {'contentRightsDeclaration': 'DOES_NOT_USE_THIRD_PARTY_CONTENT'}))
    def shots():
        l = api('GET', f'/v1/appStoreVersions/{ver}/appStoreVersionLocalizations')['data'][0]['id']; files = sorted(glob.glob(HERE + '/screenshots/*.png')); assert files, 'no screenshots'
        for s in api('GET', f'/v1/appStoreVersionLocalizations/{l}/appScreenshotSets')['data']:
            if s['attributes']['screenshotDisplayType'] == 'APP_IPHONE_67': api('DELETE', '/v1/appScreenshotSets/' + s['id'])
        s = new('appScreenshotSets', {'screenshotDisplayType': 'APP_IPHONE_67'}, {'appStoreVersionLocalization': rel('appStoreVersionLocalizations', l)})['id']
        for f in files: upload('appScreenshots', {'appScreenshotSet': rel('appScreenshotSets', s)}, f)
    step('screenshots', shots)
    def free():
        if api('GET', f'/v1/apps/{app}/appPricePoints' + q(filter__territory='USA', limit=1))['data'][0]['attributes']['customerPrice'] not in ('0', '0.0', '0.00'): raise ApiError('free price not found')
        p = api('GET', f'/v1/apps/{app}/appPricePoints' + q(filter__territory='USA', limit=1))['data'][0]['id']
        new('appPriceSchedules', None, {'app': rel('apps', app), 'baseTerritory': rel('territories', 'USA'), 'manualPrices': {'data': [{'type': 'appPrices', 'id': '${p}'}]}}, inc=[{'type': 'appPrices', 'id': '${p}', 'attributes': {'startDate': None}, 'relationships': {'appPricePoint': rel('appPricePoints', p)}}])
    step('free download', free)
    places = [t['id'] for t in api('GET', '/v1/territories' + q(limit=200))['data']]; terr = {'data': [{'type': 'territories', 'id': t} for t in places]}
    gs = api('GET', f'/v1/apps/{app}/subscriptionGroups')['data']; g = next((x['id'] for x in gs if x['attributes']['referenceName'] == L['group']), None) or new('subscriptionGroups', {'referenceName': L['group']}, {'app': rel('apps', app)})['id']
    if not api('GET', f'/v1/subscriptionGroups/{g}/subscriptionGroupLocalizations')['data']: step('subscription group name', lambda: new('subscriptionGroupLocalizations', {'name': L['group'], 'locale': 'en-US'}, {'subscriptionGroup': rel('subscriptionGroups', g)}))
    have = {s['attributes']['productId']: s['id'] for s in api('GET', f'/v1/subscriptionGroups/{g}/subscriptions')['data']}
    for s in L['subscriptions']:
        sid = have.get(s['id']) or new('subscriptions', {'name': s['name'], 'productId': s['id'], 'subscriptionPeriod': s['period'], 'familySharable': False, 'groupLevel': 1, 'reviewNote': L['reviewNote']}, {'group': rel('subscriptionGroups', g)})['id']; me = {'subscription': rel('subscriptions', sid)}
        if not api('GET', f'/v1/subscriptions/{sid}/subscriptionLocalizations')['data']: step(s['name'] + ' name', lambda: new('subscriptionLocalizations', {'name': s['name'], 'description': s['description'], 'locale': 'en-US'}, me))
        step(s['name'] + ' countries', lambda: new('subscriptionAvailabilities', {'availableInNewTerritories': True}, {**me, 'availableTerritories': terr}))
        def price():
            if api('GET', f'/v1/subscriptions/{sid}/prices' + q(limit=1))['data']: return
            url, hit = f'/v1/subscriptions/{sid}/pricePoints' + q(filter__territory='USA', limit=200), None
            while url and not hit: r = api('GET', url); hit = next((p['id'] for p in r['data'] if float(p['attributes']['customerPrice']) == float(s['price'])), None); url = r.get('links', {}).get('next')
            assert hit, f"no ${s['price']} price"; todo, url = [('USA', hit)], f'/v1/subscriptionPricePoints/{hit}/equalizations' + q(include='territory', limit=200)
            while url: r = api('GET', url); todo += [(p['relationships']['territory']['data']['id'], p['id']) for p in r['data']]; url = r.get('links', {}).get('next')
            for t, p in todo: new('subscriptionPrices', {'startDate': None}, {**me, 'territory': rel('territories', t), 'subscriptionPricePoint': rel('subscriptionPricePoints', p)})
        step(f"{s['name']} price ${s['price']}", price)
        def pic():
            try: old = api('GET', f'/v1/subscriptions/{sid}/appStoreReviewScreenshot').get('data')
            except ApiError: old = None
            if not old: upload('subscriptionAppStoreReviewScreenshots', me, HERE + '/paywall.png')
        step(s['name'] + ' review picture', pic)
def build(num):
    app = the_app(); ver = version(app)
    for _ in range(60):
        b = api('GET', '/v1/builds' + q(filter__app=app, filter__version=num))['data']; st = b[0]['attributes']['processingState'] if b else 'not there yet'; print('build', num, st, flush=True)
        if st == 'VALID': api('PATCH', f'/v1/appStoreVersions/{ver}/relationships/build', rel('builds', b[0]['id'])); return print('done  build attached to version')
        if st in ('INVALID', 'FAILED'): sys.exit('Apple rejected the build. The reason is in the email Apple sent.')
        time.sleep(30)
    sys.exit('Apple is still processing the build. Run this again later.')
if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'check': print('key works, app found:', the_app())
    elif c == 'fill': fill()
    elif c == 'build': build(sys.argv[2])
    if problems: print('\nLeft to sort out:\n- ' + '\n- '.join(problems)); sys.exit(1)
