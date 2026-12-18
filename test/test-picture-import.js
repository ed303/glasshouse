var assert = require('assert');
var EventEmitter = require('events').EventEmitter;
var lgs = require('../server/lib/lgsettings');
var routes = require('../server/lib/routes');
var g3Films = require('../docs/picture-packs/g3-films.json');
var g3FullPack = require('../docs/picture-packs/g3-films-jeux-19.6.json');
var g3Pack = require('../docs/picture-packs/g3-films-sdr-filmmaker.json');
var g3Model = require('./fixtures/audio-g3.json').responses['com.webos.service.tv.systemproperty/getSystemInfo'];

var dim, values, desc, writes, reads, beforeRead, writeReply, applyPending, concurrent, modelReply, modelReads;
var targets, targetReads, targetWrites, corruptEcho, partialTargetRead, failGroupedLive, modeReply, modeSelectorReply;
var foregroundId, foregroundIds, truMotionValues, appEcho, appModeEcho, appWrites;
var previewURL = '/api/picture/import/preview';
var applyURL = '/api/picture/import/apply';

function reset() {
  dim = { input: 'hdmi4', pictureMode: 'cinema', dynamicRange: 'sdr' };
  values = { pictureMode: 'cinema', backlight: '80', contrast: 50, color: 20, sharpness: '10', gamma: 'low',
    dynamicColor: 'off', colorManagementHueRed: 0, pictureSettingModified: { cinema: false } };
  desc = {
    backlight: { range: { min: 0, max: 100 } },
    contrast: { range: { min: 0, max: 80, interval: 2 } },
    color: { range: { min: 0, max: 100 } },
    gamma: { arrayExt: [{ value: 'low' }, { value: 'medium' }, { value: 'high1', active: false }] },
    dynamicColor: { array: ['off', 'user'] },
    colorManagementHueRed: { range: { min: -30, max: 30 } }
  };
  writes = [];
  targets = {};
  targetReads = [];
  targetWrites = [];
  corruptEcho = false;
  partialTargetRead = false;
  failGroupedLive = false;
  modeReply = null;
  modeSelectorReply = null;
  foregroundId = null;
  foregroundIds = [];
  truMotionValues = {};
  appEcho = null;
  appModeEcho = null;
  appWrites = [];
  reads = 0;
  beforeRead = null;
  writeReply = null;
  applyPending = null;
  concurrent = null;
  modelReply = g3Model;
  modelReads = 0;
}
reset();

lgs.init({
  luna: function (uri, payload, cb) {
    if (uri === 'com.webos.service.tv.systemproperty/getSystemProperties') {
      assert.deepEqual(payload, { keys: ['modelName'] });
      modelReads++;
      return cb(modelReply);
    }
    if (uri === 'com.webos.applicationManager/getForegroundAppInfo') {
      return cb({ appId: foregroundIds.length ? foregroundIds.shift() : foregroundId });
    }
    assert.strictEqual(payload.category, 'picture');
    if (/\/getSystemSettings$/.test(uri)) {
      reads++;
      if (beforeRead) beforeRead();
      if (payload.app_id) {
        assert.deepEqual(payload.keys, ['truMotionMode']);
        assert.strictEqual(payload.dimension.input, dim.input);
        assert.strictEqual(payload.dimension.dynamicRange, undefined);
        var appMode = payload.dimension.pictureMode;
        return cb({ returnValue: true, app_id: appEcho || payload.app_id,
          dimension: { input: dim.input, pictureMode: appModeEcho || appMode },
          settings: { truMotionMode: truMotionValues[appMode] } });
      }
      if (payload.dimension && payload.keys && payload.keys[0] === 'pictureMode') {
        assert.deepEqual(payload.keys, ['pictureMode']);
        assert.deepEqual(payload.dimension, { input: dim.input, dynamicRange: dim.dynamicRange });
        return cb(modeSelectorReply || { returnValue: true, dimension: payload.dimension,
          settings: { pictureMode: dim.pictureMode } });
      }
      if (payload.dimension) {
        var address = payload.dimension.input + '/' + payload.dimension.pictureMode;
        targetReads.push(address);
        assert.strictEqual(payload.dimension.dynamicRange, undefined);
        var target = targets[address];
        if (!target) return cb({ returnValue: false });
        if (!payload.keys) return cb({ returnValue: true, dimension: payload.dimension, settings: target });
        if (failGroupedLive && payload.keys.indexOf('gamma') !== -1) return cb({ returnValue: false });
        var requested = {};
        var missing = [];
        payload.keys.forEach(function (key) {
          if (Object.prototype.hasOwnProperty.call(target, key)) requested[key] = target[key];
          else missing.push(key);
        });
        var reply = { returnValue: true, dimension: corruptEcho ? dim : payload.dimension, settings: requested };
        if (partialTargetRead && missing.length) {
          reply.returnValue = false;
          reply.errorKey = missing;
        }
        return cb(reply);
      }
      return cb({ returnValue: true, dimension: JSON.parse(JSON.stringify(dim)), settings: JSON.parse(JSON.stringify(values)) });
    }
    if (/\/getSystemSettingDesc$/.test(uri)) {
      return cb({ results: payload.keys.filter(function (key) { return !!desc[key]; }).map(function (key) {
        return { key: key, values: desc[key], ui: desc[key].ui };
      }) });
    }
    assert.ok(/\/setSystemSettings$/.test(uri), uri);
    assert.strictEqual(payload.current_app, undefined);
    if (payload.app_id) {
      assert.deepEqual(payload.dimension, { input: 'default', pictureMode: dim.pictureMode });
      assert.strictEqual(payload.setAll, undefined);
      assert.deepEqual(Object.keys(payload.settings), ['truMotionMode']);
      appWrites.push(payload.app_id);
      truMotionValues[payload.dimension.pictureMode] = payload.settings.truMotionMode;
      return cb({ returnValue: true });
    }
    writes.push(JSON.parse(JSON.stringify(payload.settings)));
    if (payload.settings.pictureMode) {
      assert.deepEqual(payload.dimension, { input: dim.input, dynamicRange: dim.dynamicRange });
      assert.deepEqual(Object.keys(payload.settings), ['pictureMode']);
      if (modeReply) return modeReply(payload.settings.pictureMode, cb);
      activateMode(payload.settings.pictureMode);
      return cb({ returnValue: true });
    }
    var destination = values;
    if (payload.dimension) {
      assert.deepEqual(Object.keys(payload.dimension).sort(), ['input', 'pictureMode']);
      var address = payload.dimension.input + '/' + payload.dimension.pictureMode;
      targetWrites.push(address);
      destination = targets[address];
      assert.ok(destination);
      assert.strictEqual(payload.setAll, undefined);
    }
    if (writeReply) return writeReply(payload.settings, cb, payload.dimension);
    Object.keys(payload.settings).forEach(function (key) { destination[key] = payload.settings[key]; });
    cb({ returnValue: true });
  },
  lunaCached: function () { throw new Error('an import must use fresh reads'); },
  clearLunaCache: function () {}
});

function file(settings, dimension) {
  return { format: 'glasshouse-picture-settings', version: 1, dimension: dimension || {
    input: 'hdmi4', pictureMode: 'cinema', dynamicRange: 'sdr'
  }, settings: settings };
}

function request(url, data, options) {
  options = options || {};
  var req = new EventEmitter();
  req.method = options.method || 'POST';
  req.url = url;
  req.headers = { host: 'tv.local', 'content-type': options.type || 'application/json' };
  if (!options.noAuth) req.headers.authorization = 'Bearer test-picture-token';
  if (options.origin) req.headers.origin = options.origin;
  req.connection = { remoteAddress: '198.51.100.2' };
  req.setEncoding = function () {};
  var result = {};
  routes.handleRequest(req, {
    writeHead: function (code, headers) { result.code = code; result.headers = headers; },
    end: function (body) { result.body = JSON.parse(body); }
  });
  req.emit('data', options.raw === undefined ? JSON.stringify(data) : options.raw);
  req.emit('end');
  return result;
}

function preview(settings) { return request(previewURL, file(settings)); }
function apply(confirmation) { return request(applyURL, { confirmation: confirmation }); }
routes.init({ config: { token: 'test-picture-token', allowControl: true }, lgSettings: lgs });

assert.strictEqual(request(previewURL, file({}), { noAuth: true }).code, 401);
assert.strictEqual(request(applyURL, {}, { noAuth: true }).code, 401);
assert.strictEqual(request(previewURL, file({}), { origin: 'https://other.invalid' }).code, 403);
assert.strictEqual(request(applyURL, {}, { origin: 'https://other.invalid' }).code, 403);
assert.strictEqual(request(previewURL, file({}), { type: 'text/plain' }).code, 415);
assert.strictEqual(request(previewURL, file({}), { method: 'GET' }).code, 405);
assert.strictEqual(request(applyURL, {}, { method: 'GET' }).code, 405);
assert.strictEqual(request(previewURL, {}, { raw: '{' }).code, 400);
assert.strictEqual(request(previewURL, {}, { raw: new Array(81922).join('x') }).code, 413);
assert.strictEqual(request(previewURL, {}, { raw: '[]' }).code, 400);
assert.strictEqual(request(previewURL, file([])).code, 400);
assert.strictEqual(request(previewURL, file({}, { input: 'hdmi4' })).code, 400);
assert.strictEqual(request(previewURL, { format: 'glasshouse-picture-settings', version: 2, dimension: dim, settings: {} }).code, 400);
assert.strictEqual(apply('never issued').code, 409);
assert.strictEqual(reads, 0);
routes.init({ config: { token: 'test-picture-token', allowControl: false }, lgSettings: lgs });
assert.strictEqual(preview({ contrast: 52 }).code, 403);
assert.strictEqual(apply('never issued').code, 403);
assert.strictEqual(reads, 0);
routes.init({ config: { token: 'test-picture-token', allowControl: true }, lgSettings: lgs });

var document = JSON.parse('{"backlight":"75","contrast":50,"color":0,"gamma":"medium","pictureMode":"game","energySaving":"off","blackLevel":"low","truMotionMode":"off","whiteBalanceMethod":"22","pictureSettingModified":true,"__proto__":{},"unknown":true}');
var first = preview(document);
assert.strictEqual(first.code, 200);
assert.strictEqual(first.headers['Cache-Control'], 'no-store');
assert.strictEqual(first.body.dimension.input, 'hdmi4');
assert.deepEqual(first.body.changes.map(function (row) { return [row.key, row.from, row.to]; }),
  [['backlight', 80, 75], ['color', 20, 0], ['gamma', 'low', 'medium']]);
assert.deepEqual(first.body.unchanged, ['contrast']);
assert.strictEqual(first.body.skipped.length, 8);
assert.strictEqual(writes.length, 0, 'preview performs only reads');
var success = apply(first.body.confirmation);
assert.strictEqual(success.code, 200);
assert.strictEqual(success.body.applied.length, 3);
assert.strictEqual(writes[0].backlight, 75);
assert.strictEqual(writes[1].color, 0);
assert.strictEqual(writes[2].gamma, 'medium');
assert.deepEqual(values.pictureSettingModified, { cinema: true });
assert.strictEqual(apply(first.body.confirmation).code, 409, 'confirmation is one-use');
assert.strictEqual(writes.length, 3);

reset();
var skip = preview({ backlight: true, contrast: 51, gamma: 'high1', colorManagementHueRed: 1, sharpness: 12 });
assert.deepEqual(skip.body.skipped.map(function (row) { return row.reason; }), ['value', 'value', 'value', 'unavailable', 'unavailable']);
assert.strictEqual(skip.body.confirmation, undefined);
assert.strictEqual(preview({ contrast: 50 }).body.confirmation, undefined);
desc.color.ui = { visible: false };
assert.strictEqual(preview({ color: 5 }).body.skipped[0].reason, 'unavailable');
desc.color.ui = { active: false };
assert.strictEqual(preview({ color: 5 }).body.skipped[0].reason, 'unavailable');
assert.strictEqual(writes.length, 0);

reset();
values.dynamicColor = 'user';
var cms = preview({ dynamicColor: 'off', colorManagementHueRed: 4 });
assert.deepEqual(cms.body.changes.map(function (row) { return row.key; }), ['colorManagementHueRed', 'dynamicColor']);
assert.strictEqual(apply(cms.body.confirmation).code, 200);
assert.strictEqual(values.colorManagementHueRed, 4);
assert.strictEqual(values.dynamicColor, 'off');

['input', 'pictureMode', 'dynamicRange', '_3dStatus'].forEach(function (key) {
  reset();
  var token = preview({ contrast: 52 }).body.confirmation;
  dim[key] = 'changed';
  assert.strictEqual(apply(token).code, 409);
  assert.strictEqual(writes.length, 0);
});
reset();
var token = preview({ contrast: 52 }).body.confirmation;
values.contrast = 54;
assert.strictEqual(apply(token).code, 409);
assert.strictEqual(writes.length, 0);
assert.strictEqual(request(previewURL, file({ contrast: 52 }, { input: 'hdmi1', pictureMode: 'cinema', dynamicRange: 'sdr' })).code, 409);
values.isfMode = { cinema: 'locked' };
assert.strictEqual(preview({ contrast: 52 }).code, 409);
dim.input = 'gallery';
assert.strictEqual(preview({ contrast: 52 }).code, 409);
delete dim.dynamicRange;
assert.strictEqual(preview({ contrast: 52 }).code, 503);

// Context changes after a verified write and before Glasshouse attempts the next.
reset();
token = preview({ backlight: 75, contrast: 52, gamma: 'medium' }).body.confirmation;
beforeRead = function () { if (reads === 5) dim.input = 'hdmi1'; };
var partial = apply(token);
assert.strictEqual(partial.code, 409);
assert.strictEqual(writes.length, 1);
assert.deepEqual(partial.body.applied.map(function (row) { return row.key; }), ['backlight']);
assert.strictEqual(partial.body.failed.key, 'contrast');
assert.strictEqual(partial.body.uncertain, false);
assert.deepEqual(partial.body.remaining.map(function (row) { return row.key; }), ['gamma']);

reset();
token = preview({ backlight: 75, contrast: 52 }).body.confirmation;
writeReply = function (_, cb) { cb({ returnValue: true }); }; // The value did not stick.
var unverified = apply(token);
assert.strictEqual(unverified.code, 409);
assert.strictEqual(unverified.body.uncertain, true);
assert.strictEqual(unverified.body.applied.length, 0);
assert.strictEqual(writes.length, 1);

reset();
token = preview({ contrast: 52 }).body.confirmation;
concurrent = preview({ color: 30 }).body.confirmation;
writeReply = function (_, cb) { applyPending = cb; };
var pending = apply(token);
assert.strictEqual(pending.code, undefined);
assert.strictEqual(apply(concurrent).code, 409, 'no second batch while a write is pending');
applyPending({ returnValue: false });
assert.strictEqual(pending.body.uncertain, false);
assert.strictEqual(pending.body.applied.length, 0);
writeReply = null;
assert.strictEqual(apply(concurrent).code, 200, 'a refusal releases the import lock');

reset();
var clock = Date.now;
var now = clock();
try {
  Date.now = function () { return now; };
  token = preview({ contrast: 52 }).body.confirmation;
  now += 5 * 60 * 1000;
  assert.strictEqual(apply(token).code, 409);
  assert.strictEqual(writes.length, 0);
} finally {
  Date.now = clock;
}
function activateMode(mode) {
  dim.pictureMode = mode;
  values = targets[dim.input + '/' + mode];
  assert.ok(values, 'known test picture mode');
}

function g3FilmMaker() {
  reset();
  dim = { input: 'default', pictureMode: 'filmMaker', dynamicRange: 'sdr' };
  values = { pictureMode: 'filmMaker', contrast: '85', brightness: 50, color: 50 };
  targets['default/filmMaker'] = values;
  targets['default/hdrCinema'] = { contrast: 100, brightness: 48, color: 70 };
  targets['default/dolbyHdrVivid'] = { contrast: 97, brightness: 50, color: 50 };
}

var sdrId = g3Films.profiles[0].id;
var hdrId = g3Films.profiles[1].id;
var dvId = g3Films.profiles[2].id;
function previewPack(selection) {
  return request(previewURL, { pack: g3Films, selectedProfiles: selection });
}

g3FilmMaker();
assert.strictEqual(request(previewURL, g3Pack, { noAuth: true }).code, 401);
assert.strictEqual(modelReads, 0);
var batch = request(previewURL, g3Films);
assert.strictEqual(batch.code, 200);
assert.deepEqual(batch.body.batchProfiles.map(function (row) { return row.id; }), [sdrId, hdrId, dvId]);
assert.deepEqual(batch.body.batchProfiles[1].changes.map(function (row) { return [row.key, row.from, row.to]; }),
  [['brightness', 48, 49], ['color', 70, 50]]);
assert.deepEqual(batch.body.batchProfiles[0].unchanged, ['contrast']);
assert.strictEqual(writes.length, 0, 'loading the pack only previews the values');
var appliedBatch = apply(batch.body.confirmation);
assert.strictEqual(appliedBatch.code, 200);
assert.strictEqual(appliedBatch.body.applied.length, 7);
assert.deepEqual(appliedBatch.body.completedProfiles, [sdrId, hdrId, dvId]);
assert.deepEqual(targetWrites, ['default/filmMaker', 'default/filmMaker', 'default/hdrCinema', 'default/hdrCinema',
  'default/dolbyHdrVivid', 'default/dolbyHdrVivid', 'default/dolbyHdrVivid']);
assert.deepEqual(writes, [{ brightness: 49 }, { color: 55 }, { brightness: 49 }, { color: 50 },
  { contrast: 100 }, { brightness: 46 }, { color: 48 }]);
assert.strictEqual(apply(batch.body.confirmation).code, 409);
assert.strictEqual(request(previewURL, g3Films).body.confirmation, undefined);

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
assert.deepEqual(batch.body.batchProfiles.map(function (row) { return row.id; }), [hdrId, dvId]);
assert.deepEqual(batch.body.packProfiles.map(function (row) { return [row.id, row.selected, row.active]; }),
  [[sdrId, false, true], [hdrId, true, false], [dvId, true, false]]);
assert.strictEqual(apply(batch.body.confirmation).body.applied.length, 5);
assert.strictEqual(values.color, 50);
assert.strictEqual(targetReads.indexOf('default/filmMaker'), -1, 'no targeted read for a deselected profile');
assert.strictEqual(targetWrites.indexOf('default/filmMaker'), -1, 'no targeted write for a deselected profile');
assert.strictEqual(previewPack([]).body.confirmation, undefined);
assert.strictEqual(previewPack(['missing']).code, 400);
assert.strictEqual(previewPack([hdrId, hdrId]).code, 400);

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
targets['default/dolbyHdrVivid'].contrast = 99;
assert.strictEqual(apply(batch.body.confirmation).code, 409);
assert.strictEqual(writes.length, 0, 'a stale later profile blocks every write');

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
dim.dynamicRange = 'hdr';
assert.strictEqual(apply(batch.body.confirmation).code, 409);
assert.strictEqual(writes.length, 0, 'changes to the displayed profile invalidate confirmation');

g3FilmMaker();
corruptEcho = true;
assert.strictEqual(previewPack([hdrId]).code, 503);
assert.strictEqual(writes.length, 0, 'an unverified dimension never receives a token');

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
writeReply = function (settings, cb, dimension) {
  if (dimension.pictureMode === 'dolbyHdrVivid') return cb({ returnValue: false });
  Object.keys(settings).forEach(function (key) { targets['default/hdrCinema'][key] = settings[key]; });
  cb({ returnValue: true });
};
var interrupted = apply(batch.body.confirmation);
assert.strictEqual(interrupted.code, 409);
assert.strictEqual(interrupted.body.applied.length, 2);
assert.deepEqual(interrupted.body.completedProfiles, [hdrId]);
assert.strictEqual(interrupted.body.failed.profileId, dvId);
assert.strictEqual(interrupted.body.uncertain, true);
assert.strictEqual(interrupted.body.remaining.length, 2);
assert.strictEqual(targetWrites.length, 3);

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
writeReply = function (settings, cb) {
  Object.keys(settings).forEach(function (key) { values[key] = settings[key]; });
  cb({ returnValue: true });
};
assert.strictEqual(apply(batch.body.confirmation).body.uncertain, true);
assert.deepEqual(targetWrites, ['default/hdrCinema'], 'stop if the TV ignores the addressed mode');
assert.strictEqual(targets['default/hdrCinema'].brightness, 48);

g3FilmMaker();
batch = previewPack([hdrId, dvId]);
writeReply = function (settings, cb) {
  Object.keys(settings).forEach(function (key) {
    values[key] = settings[key];
    targets['default/hdrCinema'][key] = settings[key];
  });
  cb({ returnValue: true });
};
assert.strictEqual(apply(batch.body.confirmation).body.uncertain, true);
assert.deepEqual(targetWrites, ['default/hdrCinema'], 'stop if a targeted write also spills into the displayed profile');

g3FilmMaker();
modelReply = { returnValue: true, modelName: 'OLED55C36LA' };
assert.strictEqual(request(previewURL, g3Pack).code, 409);
modelReply = null;
assert.strictEqual(request(previewURL, g3Pack).code, 503);
assert.strictEqual(reads, 0, 'an unknown or incompatible model cannot preview the pack');

[
  function (pack) { pack.version = 2; },
  function (pack) { pack.profiles.push(pack.profiles[0]); },
  function (pack) { pack.profiles[0].target.source = 'usb'; },
  function (pack) { pack.profiles[0].settings.energySaving = 'off'; },
  function (pack) { pack.profiles[0].settings.contrast = '85'; }
].forEach(function (change) {
  g3FilmMaker();
  var invalid = JSON.parse(JSON.stringify(g3Pack));
  change(invalid);
  assert.strictEqual(request(previewURL, invalid).code, 400);
  assert.strictEqual(modelReads, 0);
});

g3FilmMaker();
var extra = JSON.parse(JSON.stringify(g3Pack));
extra.profiles[0].settings.edgeEnhancer = 'off';
extra.profiles[0].settings.contrast = 101;
delete values.brightness;
var skippedPack = request(previewURL, extra);
assert.deepEqual(skippedPack.body.batchProfiles[0].skipped.map(function (row) { return [row.key, row.reason]; }),
  [['edgeEnhancer', 'outside'], ['contrast', 'value'], ['brightness', 'unavailable']]);
assert.strictEqual(skippedPack.body.batchProfiles[0].changes.length, 1);

g3FilmMaker();
var ambiguous = JSON.parse(JSON.stringify(g3Films));
var duplicate = JSON.parse(JSON.stringify(ambiguous.profiles[0]));
duplicate.id = 'other-sdr';
ambiguous.profiles.push(duplicate);
assert.strictEqual(request(previewURL, ambiguous).code, 409);
assert.strictEqual(request(previewURL, { pack: ambiguous, selectedProfiles: [sdrId] }).body.batchProfiles[0].id, sdrId);

g3FilmMaker();
values.isfMode = { hdrCinema: 'locked' };
assert.strictEqual(previewPack([hdrId]).code, 409);
assert.strictEqual(writes.length, 0);

g3FilmMaker();
var hdmiPack = JSON.parse(JSON.stringify(g3Pack));
hdmiPack.profiles[0].target.source = 'hdmi';
assert.strictEqual(request(previewURL, hdmiPack).code, 409);
dim.input = 'hdmi4';
targets['hdmi4/filmMaker'] = values;
var hdmi = request(previewURL, hdmiPack);
assert.strictEqual(hdmi.body.batchProfiles[0].dimension.input, 'hdmi4');
dim.input = 'hdmi2';
assert.strictEqual(apply(hdmi.body.confirmation).code, 409, 'an HDMI profile binds to its previewed port');
assert.strictEqual(writes.length, 0);

function fullPackOnHdmi() {
  g3FilmMaker();
  dim.input = 'hdmi4';
  values = { pictureMode: 'filmMaker', contrast: 85, brightness: 49, color: 55, backlight: 5,
    tint: '2', colorTemperature: '-50', sharpness: '10' };
  targets['hdmi4/filmMaker'] = values;
  targets['default/dolbyHdrVivid'].backlight = '90';
  targets['default/dolbyHdrVivid'].tint = '0';
  targets['default/dolbyHdrVivid'].colorTemperature = '-40';
  targets['default/dolbyHdrVivid'].gamma = 'low';
  partialTargetRead = true;
}

fullPackOnHdmi();
var gameSdr = 'hdmi-jeu-sdr-filmmaker';
var fullPreview = request(previewURL, { pack: g3FullPack, selectedProfiles: [dvId, gameSdr] });
assert.strictEqual(fullPreview.code, 200);
assert.strictEqual(writes.length, 0);
var fullGroups = fullPreview.body.batchProfiles;
assert.deepEqual(fullGroups.map(function (group) { return group.id; }), [dvId, gameSdr]);
assert.ok(fullGroups[0].skipped.some(function (row) { return row.key === 'gamma' && row.reason === 'signal'; }));
assert.ok(fullGroups[0].skipped.some(function (row) { return row.key === 'sharpness' && row.reason === 'unavailable'; }));
assert.deepEqual(fullGroups[1].changes.map(function (row) { return [row.key, row.from, row.to]; }),
  [['tint', 2, 0], ['colorTemperature', -50, -45], ['sharpness', 10, 0]]);
var fullResult = apply(fullPreview.body.confirmation);
assert.strictEqual(fullResult.code, 200);
assert.deepEqual(fullResult.body.completedProfiles, []);
assert.strictEqual(targets['default/dolbyHdrVivid'].backlight, 100);
assert.strictEqual(targets['default/dolbyHdrVivid'].colorTemperature, -45);
assert.strictEqual(targets['default/dolbyHdrVivid'].sharpness, undefined);
assert.strictEqual(values.colorTemperature, -45);
assert.strictEqual(values.sharpness, 0);
assert.strictEqual(values.backlight, 5);
assert.ok(targetReads.concat(targetWrites).every(function (address) {
  return address === 'default/dolbyHdrVivid' || address === 'hdmi4/filmMaker';
}));

fullPackOnHdmi();
fullPreview = request(previewURL, { pack: g3FullPack, selectedProfiles: [dvId] });
targets['default/dolbyHdrVivid'].colorTemperature = -42;
assert.strictEqual(apply(fullPreview.body.confirmation).code, 409);
assert.strictEqual(writes.length, 0, 'a stale new slider stops the lot before any write');

fullPackOnHdmi();
delete targets['default/dolbyHdrVivid'].contrast;
assert.strictEqual(request(previewURL, { pack: g3FullPack, selectedProfiles: [dvId] }).code, 503);
assert.strictEqual(writes.length, 0, 'a failed read of a base setting is not an optional skip');

function setupTemporarySwitch() {
  g3FilmMaker();
  values.gamma = 'high2';
  targets['default/hdrCinema'].gamma = 'low';
  targets['default/cinema'] = { pictureMode: 'cinema', gamma: 'low', realCinema: 'off', contrast: 75 };
  desc.pictureMode = { array: ['filmMaker', 'cinema'] };
  desc.realCinema = { array: ['on', 'off'] };
  var pack = JSON.parse(JSON.stringify(g3Films));
  pack.profiles[0].id = 'sdr-cinema';
  pack.profiles[0].target.mode = 'cinema';
  pack.profiles[0].settings = { gamma: 'medium', realCinema: true };
  pack.profiles[1].settings = { gamma: 'medium' };
  return pack;
}

function previewTemporary(pack, enabled) {
  return request(previewURL, { pack: pack, selectedProfiles: ['sdr-cinema', hdrId], temporarySwitch: enabled });
}

var switchPack = setupTemporarySwitch();
var disabledSwitch = previewTemporary(switchPack, false);
assert.strictEqual(disabledSwitch.body.confirmation, undefined);
assert.deepEqual(disabledSwitch.body.batchProfiles[0].skipped.map(function (row) { return row.reason; }),
  ['switchDisabled', 'switchDisabled']);
assert.strictEqual(disabledSwitch.body.batchProfiles[1].skipped[0].reason, 'signal');
assert.ok(targetReads.indexOf('default/hdrCinema') !== -1, 'read inactive choices without changing signal');
assert.deepEqual(targetWrites, []);
failGroupedLive = true;
var switchPlan = previewTemporary(switchPack, true);
assert.strictEqual(switchPlan.code, 200);
assert.strictEqual(writes.length, 0, 'preview never switches the displayed mode');
assert.strictEqual(switchPlan.body.batchProfiles[0].liveChanges[0].switchMode, true);
var switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 200);
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { gamma: 'medium' }, { realCinema: 'on' }, { pictureMode: 'filmMaker' }]);
assert.strictEqual(switched.body.restoredMode, 'filmMaker');
assert.strictEqual(values.gamma, 'high2', 'temporary changes do not spill into the starting profile');
assert.strictEqual(switched.body.skipped[0].dimension.dynamicRange, 'hdr');
assert.deepEqual(targetWrites, ['default/cinema', 'default/cinema']);
assert.strictEqual(targetReads.indexOf('default/dolbyHdrVivid'), -1);
assert.strictEqual(apply(switchPlan.body.confirmation).code, 409);

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
writeReply = function (settings, cb) {
  if (settings.realCinema) return cb({ returnValue: false });
  values.gamma = settings.gamma;
  cb({ returnValue: true });
};
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 409);
assert.strictEqual(switched.body.applied.length, 1);
assert.strictEqual(switched.body.failed.key, 'realCinema');
assert.strictEqual(switched.body.restoredMode, 'filmMaker');
assert.strictEqual(dim.pictureMode, 'filmMaker');

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
modeReply = function (mode, cb) {
  activateMode(mode);
  cb(mode === 'cinema' ? null : { returnValue: true });
};
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 409);
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { pictureMode: 'filmMaker' }]);
assert.strictEqual(switched.body.restoredMode, 'filmMaker');
assert.strictEqual(switched.body.failed, undefined);
assert.strictEqual(switched.body.remaining.length, 2);
assert.ok(switched.body.error.indexOf('did not acknowledge') !== -1);

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
modeSelectorReply = { returnValue: true, dimension: { input: 'default', dynamicRange: 'hdr' },
  settings: { pictureMode: 'filmMaker' } };
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 409);
assert.strictEqual(switched.body.remaining.length, 2);
assert.strictEqual(writes.length, 0, 'a mismatched mode selector cannot start a temporary switch');

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
var refusedRestore = 0;
modeReply = function (mode, cb) {
  if (mode === 'filmMaker') {
    refusedRestore++;
    return cb({ returnValue: false });
  }
  activateMode(mode);
  cb({ returnValue: true });
};
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 409);
assert.strictEqual(refusedRestore, 2);
assert.ok(switched.body.restoreError.indexOf('filmMaker') !== -1);
assert.strictEqual(switched.body.restoredMode, undefined);

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
writeReply = function (settings, cb) {
  values.gamma = settings.gamma;
  dim.dynamicRange = 'hdr';
  activateMode('hdrCinema');
  cb({ returnValue: true });
};
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 409);
assert.ok(switched.body.restoreError);
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { gamma: 'medium' }], 'never switches a different signal to restore');

switchPack = setupTemporarySwitch();
switchPlan = previewTemporary(switchPack, true);
modeReply = function (mode, cb) {
  activateMode(mode);
  if (mode === 'cinema') desc.gamma.ui = { active: false };
  cb({ returnValue: true });
};
switched = apply(switchPlan.body.confirmation);
assert.strictEqual(switched.code, 200);
assert.strictEqual(switched.body.skipped[1].key, 'gamma');
assert.strictEqual(switched.body.skipped[1].reason, 'unavailable');
assert.strictEqual(switched.body.restoredMode, 'filmMaker');
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { realCinema: 'on' }, { pictureMode: 'filmMaker' }]);

g3FilmMaker();
var litefin = require('../docs/picture-packs/g3-litefin-films.json');
var hdrFilmmaker = litefin.profiles[0];
var dolbyCinema = litefin.profiles[1];
function packProfileValues(profile, mode, sharpen) {
  var settings = { pictureMode: mode };
  Object.keys(profile.settings).forEach(function (key) {
    var value = profile.settings[key];
    settings[key] = typeof value === 'boolean' ? (value ? 'on' : 'off') : value;
  });
  settings.sharpness = sharpen;
  return settings;
}
targets['default/hdrFilmMaker'] = packProfileValues(hdrFilmmaker, 'hdrFilmMaker', 10);
targets['default/dolbyHdrCinema'] = packProfileValues(dolbyCinema, 'dolbyHdrCinema', 10);
dim.dynamicRange = 'hdr';
activateMode('hdrFilmMaker');
var litefinPreview = request(previewURL, litefin);
assert.strictEqual(litefinPreview.code, 200);
assert.strictEqual(litefinPreview.body.batchProfiles[0].dimension.pictureMode, 'hdrFilmMaker');
assert.strictEqual(litefinPreview.body.batchProfiles[1].dimension.pictureMode, 'dolbyHdrCinema');
assert.deepEqual(litefinPreview.body.packProfiles.map(function (row) { return row.active; }), [true, false]);
assert.deepEqual(litefinPreview.body.batchProfiles[1].skipped, [], 'stored matches need no Dolby Vision pass');
assert.ok(!writes.length);
assert.strictEqual(apply(litefinPreview.body.confirmation).code, 200);
assert.deepEqual(targetWrites, ['default/hdrFilmMaker', 'default/dolbyHdrCinema']);
assert.strictEqual(targetReads.indexOf('default/hdrCinema'), -1);
assert.strictEqual(targetReads.indexOf('default/dolbyHdrVivid'), -1);
assert.strictEqual(targets['default/hdrFilmMaker'].sharpness, 14);
assert.strictEqual(targets['default/dolbyHdrCinema'].sharpness, 14);

var templateWebos = require('../docs/picture-packs/g3-apps-webos.json');
assert.deepEqual(templateWebos.profiles.map(function (profile) {
  return [profile.target.signal, profile.target.mode, profile.settings.truMotionMode];
}), [['sdr', 'filmmaker', 'cinemaClear'], ['hdr', 'cinema', 'cinemaClear'], ['dolbyVision', 'vivid', 'cinemaClear']]);
assert.strictEqual(templateWebos.profiles[0].settings.backlight, 65);
var webosMotionPack = JSON.parse(JSON.stringify(templateWebos));
// Keep two profiles in one signal for the batch and rollback regression tests.
var extraProfiles = JSON.parse(JSON.stringify(litefin.profiles));
extraProfiles.forEach(function (profile) { profile.settings.truMotionMode = 'cinemaClear'; });
webosMotionPack.profiles.splice(2, 0, extraProfiles[0]);
webosMotionPack.profiles.push(extraProfiles[1]);
var appsWebos = JSON.parse(JSON.stringify(webosMotionPack));
appsWebos.profiles.forEach(function (profile) { delete profile.settings.truMotionMode; });
var hdmi1Pack = require('../docs/picture-packs/g3-hdmi1.json');
var appsModes = ['filmMaker', 'hdrCinema', 'hdrFilmMaker', 'dolbyHdrVivid', 'dolbyHdrCinema'];
var hdmiModes = ['filmMaker', 'hdrFilmMaker', 'hdrCinema'];
assert.deepEqual(hdmi1Pack.profiles.map(function (profile) {
  return [profile.target.source, profile.target.input, profile.target.signal, profile.target.mode];
}), [['hdmi', 'hdmi1', 'sdr', 'filmmaker'], ['hdmi', 'hdmi1', 'hdr', 'filmmaker'], ['hdmi', 'hdmi1', 'hdr', 'cinema']]);
assert.strictEqual(hdmi1Pack.profiles[0].settings.backlight, 65);

g3FilmMaker();
appsWebos.profiles.forEach(function (profile, index) {
  var mode = appsModes[index];
  targets['default/' + mode] = packProfileValues(profile, mode, 11);
});
activateMode('filmMaker');
var appsPreview = request(previewURL, appsWebos);
assert.strictEqual(appsPreview.code, 200);
assert.deepEqual(appsPreview.body.batchProfiles.map(function (row) { return row.dimension.pictureMode; }), appsModes);
assert.strictEqual(apply(appsPreview.body.confirmation).code, 200);
assert.deepEqual(targetWrites, appsModes.map(function (mode) { return 'default/' + mode; }));

var completeApps = request(previewURL, appsWebos);
assert.strictEqual(completeApps.code, 200);
assert.strictEqual(completeApps.body.confirmation, undefined);
completeApps.body.batchProfiles.forEach(function (profile, index) {
  assert.strictEqual(profile.unchanged.length, Object.keys(appsWebos.profiles[index].settings).length);
  assert.deepEqual(profile.skipped, []);
  assert.deepEqual(profile.liveChanges, []);
});

targets['default/hdrCinema'].gamma = 'low';
targets['default/dolbyHdrCinema'].superResolution = 'off';
var unfinishedApps = request(previewURL, appsWebos);
assert.strictEqual(unfinishedApps.body.confirmation, undefined, 'waiting signals never get a write token');
assert.deepEqual(unfinishedApps.body.batchProfiles.map(function (profile) {
  return profile.skipped.map(function (row) { return [row.key, row.reason]; });
}), [[], [['gamma', 'signal']], [], [], [['superResolution', 'signal']]]);

g3FilmMaker();
assert.strictEqual(request(previewURL, hdmi1Pack).code, 409);
dim.input = 'hdmi2';
var wrongPort = request(previewURL, hdmi1Pack);
assert.strictEqual(wrongPort.code, 409);
assert.ok(wrongPort.body.error.indexOf('HDMI 1') !== -1);
assert.deepEqual(targetReads, [], 'a fixed-port pack does not read settings from another input');

dim.input = 'hdmi1';
hdmi1Pack.profiles.forEach(function (profile, index) {
  var mode = hdmiModes[index];
  targets['hdmi1/' + mode] = packProfileValues(profile, mode, 11);
});
activateMode('filmMaker');
var hdmi1Preview = request(previewURL, hdmi1Pack);
assert.strictEqual(hdmi1Preview.code, 200);
assert.deepEqual(hdmi1Preview.body.batchProfiles.map(function (row) { return row.dimension.pictureMode; }), hdmiModes);
dim.input = 'hdmi2';
assert.strictEqual(apply(hdmi1Preview.body.confirmation).code, 409);
assert.deepEqual(writes, [], 'changing HDMI ports invalidates the preview');
dim.input = 'hdmi1';
hdmi1Preview = request(previewURL, hdmi1Pack);
assert.strictEqual(apply(hdmi1Preview.body.confirmation).code, 200);
assert.deepEqual(targetWrites, hdmiModes.map(function (mode) { return 'hdmi1/' + mode; }));
assert.strictEqual(targetReads.some(function (address) { return /expert|dolby/i.test(address); }), false);
assert.strictEqual(targets['hdmi1/filmMaker'].backlight, 65);

var invalidFixedPack = JSON.parse(JSON.stringify(hdmi1Pack));
invalidFixedPack.version = 1;
assert.strictEqual(request(previewURL, invalidFixedPack).code, 400, 'v1 does not silently drop a fixed input');
invalidFixedPack.version = 2;
delete invalidFixedPack.profiles[0].target.input;
assert.strictEqual(request(previewURL, invalidFixedPack).code, 400, 'v2 requires an explicit fixed input');

function setupMotionPack() {
  var pack = setupTemporarySwitch();
  pack.profiles = [pack.profiles[0]];
  pack.profiles[0].settings = { motionPro: false };
  values.motionPro = 'off';
  targets['default/cinema'].motionPro = 'on';
  desc.motionPro = { array: ['off', 'on'] };
  return pack;
}

function previewMotionPack(pack) {
  return request(previewURL, { pack: pack, selectedProfiles: ['sdr-cinema'], temporarySwitch: true });
}

var motionPack = setupMotionPack();
var motionPlan = previewMotionPack(motionPack);
assert.strictEqual(motionPlan.code, 200);
assert.deepEqual(motionPlan.body.batchProfiles[0].liveChanges.map(function (row) {
  return [row.key, row.from, row.to, row.switchMode];
}), [['motionPro', true, false, true]]);
assert.deepEqual(writes, [], 'preview saves the original motion value without a switch');
var motionResult = apply(motionPlan.body.confirmation);
assert.strictEqual(motionResult.code, 200);
assert.strictEqual(motionResult.body.restoredMode, 'filmMaker');
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { motionPro: 'off' }, { pictureMode: 'filmMaker' }]);
assert.deepEqual(targetWrites, ['default/cinema']);

motionPack.profiles[0].settings.motionPro = motionResult.body.applied[0].from;
motionPlan = previewMotionPack(motionPack);
assert.strictEqual(apply(motionPlan.body.confirmation).code, 200);
assert.strictEqual(targets['default/cinema'].motionPro, 'on');
assert.strictEqual(values.motionPro, 'off');

motionPack = setupMotionPack();
desc.motionPro.arrayExt = [{ value: 'off' }, { value: 'on', active: false }];
motionPlan = previewMotionPack(motionPack);
motionResult = apply(motionPlan.body.confirmation);
assert.strictEqual(motionResult.code, 200);
assert.strictEqual(motionResult.body.skipped[0].reason, 'restore');
assert.deepEqual(targetWrites, [], 'an unavailable original motion value blocks the setting write');
assert.strictEqual(motionResult.body.restoredMode, 'filmMaker');
assert.strictEqual(targets['default/cinema'].motionPro, 'on');

motionPack = setupMotionPack();
motionPack.profiles[0].settings = { motionProOLED: 'off' };
targets['default/cinema'].motionProOLED = 'high';
desc.motionProOLED = { array: ['off', 'high'] };
motionPlan = previewMotionPack(motionPack);
assert.strictEqual(apply(motionPlan.body.confirmation).code, 200);
assert.deepEqual(writes, [{ pictureMode: 'cinema' }, { motionProOLED: 'off' }, { pictureMode: 'filmMaker' }]);
assert.strictEqual(targets['default/cinema'].motionPro, 'on');

motionPack.profiles[0].settings.motionPro = false;
assert.strictEqual(previewMotionPack(motionPack).code, 400, 'a profile cannot write both black frame insertion controls');

function setupTruMotionExport() {
  g3FilmMaker();
  foregroundId = 'example.litefin';
  targets['default/cinema'] = { pictureMode: 'cinema', contrast: 75 };
  activateMode('cinema');
  truMotionValues.cinema = 'cinemaClear';
  truMotionValues.filmMaker = 'off';
  desc.truMotionMode = { array: ['off', 'cinemaClear', 'natural'] };
  return file({ truMotionMode: 'natural' }, {
    input: 'default', dynamicRange: 'sdr', pictureMode: 'cinema', app: 'example.litefin'
  });
}

var motionExport = setupTruMotionExport();
var exportedPreview = request(previewURL, motionExport);
assert.strictEqual(exportedPreview.code, 200);
assert.strictEqual(exportedPreview.body.changes[0].appId, 'example.litefin');
assert.strictEqual(exportedPreview.body.changes[0].from, 'cinemaClear');
assert.deepEqual(appWrites, []);
assert.strictEqual(apply(exportedPreview.body.confirmation).code, 200);
assert.deepEqual(appWrites, ['example.litefin']);
assert.deepEqual(truMotionValues, { cinema: 'natural', filmMaker: 'off' });

motionExport.settings.truMotionMode = exportedPreview.body.changes[0].from;
assert.strictEqual(apply(request(previewURL, motionExport).body.confirmation).code, 200);
assert.deepEqual(truMotionValues, { cinema: 'cinemaClear', filmMaker: 'off' });

motionExport = setupTruMotionExport();
exportedPreview = request(previewURL, motionExport);
foregroundId = 'example.player';
assert.strictEqual(apply(exportedPreview.body.confirmation).code, 409);
assert.strictEqual(request(previewURL, motionExport).body.skipped[0].reason, 'app');
assert.deepEqual(appWrites, []);

motionExport = setupTruMotionExport();
exportedPreview = request(previewURL, motionExport);
// The app changes during the last availability check, after re-planning.
foregroundIds = ['example.litefin', 'example.litefin', 'example.litefin', 'example.player'];
assert.strictEqual(apply(exportedPreview.body.confirmation).code, 409);
assert.deepEqual(appWrites, []);

motionExport = setupTruMotionExport();
appEcho = 'example.player';
exportedPreview = request(previewURL, motionExport);
assert.strictEqual(exportedPreview.body.skipped[0].reason, 'unavailable');
assert.strictEqual(exportedPreview.body.confirmation, undefined);

motionExport = setupTruMotionExport();
appModeEcho = 'filmMaker';
exportedPreview = request(previewURL, motionExport);
assert.strictEqual(exportedPreview.body.skipped[0].reason, 'unavailable');
assert.strictEqual(exportedPreview.body.confirmation, undefined);
assert.deepEqual(appWrites, []);

motionExport = setupTruMotionExport();
desc.truMotionMode.array = ['natural'];
exportedPreview = request(previewURL, motionExport);
assert.strictEqual(exportedPreview.body.skipped[0].reason, 'restore');
assert.strictEqual(exportedPreview.body.confirmation, undefined);

motionExport = setupTruMotionExport();
delete motionExport.dimension.app;
exportedPreview = request(previewURL, motionExport);
assert.strictEqual(exportedPreview.body.skipped[0].reason, 'outside');
assert.strictEqual(exportedPreview.body.confirmation, undefined);
var unsupportedAppPack = JSON.parse(JSON.stringify(g3Pack));
unsupportedAppPack.profiles[0].settings.truMotionMode = 'cinemaClear';
unsupportedAppPack.profiles[0].target.source = 'hdmi';
assert.strictEqual(request(previewURL, unsupportedAppPack).code, 400, 'TruMotion pack support is webOS only');

function setupWebosMotion() {
  g3FilmMaker();
  foregroundId = 'example.litefin';
  desc.pictureMode = { array: appsModes };
  desc.truMotionMode = { array: ['off', 'cinemaClear', 'natural'] };
  webosMotionPack.profiles.forEach(function (profile, index) {
    var mode = appsModes[index];
    targets['default/' + mode] = packProfileValues(profile, mode, 11);
    truMotionValues[mode] = 'off';
  });
  activateMode('filmMaker');
}

var selectedMotion = webosMotionPack.profiles.filter(function (profile, index) {
  return index !== 3;
}).map(function (profile) { return profile.id; });
function previewWebosMotion() {
  return request(previewURL, { pack: webosMotionPack, selectedProfiles: selectedMotion, temporarySwitch: true });
}

setupWebosMotion();
var rollbackPacks = [];
[
  ['sdr', 'filmMaker', ['filmMaker']],
  ['hdr', 'hdrFilmMaker', ['hdrCinema', 'hdrFilmMaker']],
  ['dolbyHdr', 'dolbyHdrVivid', ['dolbyHdrCinema']]
].forEach(function (pass) {
  dim.dynamicRange = pass[0];
  activateMode(pass[1]);
  var response = previewWebosMotion();
  assert.strictEqual(response.code, 200);
  assert.strictEqual(response.body.bySignal, true);
  var actionable = response.body.batchProfiles.filter(function (group) {
    return group.changes.length || group.liveChanges.length;
  });
  assert.deepEqual(actionable.map(function (group) { return group.dimension.pictureMode; }), pass[2]);
  assert.strictEqual(response.body.packProfiles[3].selected, false);
  assert.strictEqual(response.body.batchProfiles.some(function (group) {
    return group.dimension.pictureMode === 'dolbyHdrVivid';
  }), false);
  rollbackPacks.push({ format: webosMotionPack.format, version: webosMotionPack.version,
    profiles: actionable.map(function (group) {
      var source = webosMotionPack.profiles.filter(function (profile) { return profile.id === group.id; })[0];
      var backup = { id: source.id, title: source.title, target: source.target, settings: {} };
      group.changes.concat(group.liveChanges).forEach(function (change) { backup.settings[change.key] = change.from; });
      return backup;
    }) });
  var token = response.body.confirmation;
  var result = apply(token);
  assert.strictEqual(result.code, 200);
  assert.strictEqual(apply(token).code, 409, 'each signal needs one fresh confirmation');
  assert.strictEqual(dim.pictureMode, pass[1]);
  assert.strictEqual(truMotionValues.dolbyHdrVivid, 'off');
  assert.strictEqual(targets['default/dolbyHdrVivid'].sharpness, 11);
  pass[2].forEach(function (mode) { assert.strictEqual(truMotionValues[mode], 'cinemaClear'); });
});
assert.deepEqual(appWrites, ['example.litefin', 'example.litefin', 'example.litefin', 'example.litefin']);

['sdr', 'hdr', 'dolbyHdr'].forEach(function (signal, index) {
  dim.dynamicRange = signal;
  var origin = ['filmMaker', 'hdrFilmMaker', 'dolbyHdrVivid'][index];
  activateMode(origin);
  var restore = request(previewURL, { pack: rollbackPacks[index],
    selectedProfiles: rollbackPacks[index].profiles.map(function (profile) { return profile.id; }),
    temporarySwitch: true });
  assert.strictEqual(apply(restore.body.confirmation).code, 200);
  assert.strictEqual(dim.pictureMode, origin);
});
appsModes.forEach(function (mode) {
  assert.strictEqual(truMotionValues[mode], 'off');
  assert.strictEqual(targets['default/' + mode].sharpness, 11);
});

setupWebosMotion();
var staleMotionPack = previewWebosMotion();
foregroundId = 'example.other';
assert.strictEqual(apply(staleMotionPack.body.confirmation).code, 409);
assert.strictEqual(appWrites.length + targetWrites.length, 0);

setupWebosMotion();
dim.dynamicRange = 'hdr';
activateMode('hdrFilmMaker');
desc.truMotionMode.array = ['cinemaClear'];
var unavailableMotion = apply(previewWebosMotion().body.confirmation);
assert.strictEqual(unavailableMotion.code, 200);
assert.strictEqual(unavailableMotion.body.skipped.some(function (item) { return item.key === 'truMotionMode' && item.reason === 'restore'; }), true);
assert.strictEqual(unavailableMotion.body.restoredMode, 'hdrFilmMaker');
assert.deepEqual(appWrites, []);

console.log('Picture imports preview and verify only selected profiles with one-use confirmation and mocked Luna.');
