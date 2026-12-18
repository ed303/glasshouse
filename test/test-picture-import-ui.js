var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var g3Films = require('../docs/picture-packs/g3-films.json');
var g3Pack = require('../docs/picture-packs/g3-films-sdr-filmmaker.json');

if (parseInt(process.versions.node.split('.')[0], 10) < 8) {
  console.log('Picture import browser tests need Node 8+.');
  process.exit(0);
}

var asset = function (file) { return fs.readFileSync(path.join(__dirname, '../server/assets', file), 'utf8'); };
var html = asset('ui.html');
assert.ok(/id="pic-import-file"[^>]+onchange="previewPictureImport\(this\)"/.test(html));
assert.ok(/id="pic-import-apply"[^>]+onclick="applyPictureImport\(\)"/.test(html));

var requests = [];
var nodes = {};
var response;
var downloads = [];
function makeNode() {
  var node = { hidden: true, disabled: false, value: '', children: [] };
  Object.defineProperty(node, 'textContent', {
    set: function (value) { node.text = value; node.children = []; },
    get: function () { return node.text; }
  });
  node.appendChild = function (child) { node.children.push(child); };
  node.addEventListener = function (name, listener) { node[name] = listener; };
  return node;
}
var context = {
  q: function (id) { return nodes[id] || (nodes[id] = makeNode()); },
  t: function (_, fallback, vars) {
    return fallback.replace(/\{([^}]+)\}/g, function (match, key) { return vars ? vars[key] : match; });
  },
  api: function (url) { return url; },
  fetch: function (url, options) {
    requests.push({ url: url, body: JSON.parse(options.body), method: options.method });
    return Promise.resolve({ json: function () { return response; } });
  },
  activeTab: 'control',
  Blob: function (parts) { this.parts = parts; },
  URL: {
    createObjectURL: function (blob) { downloads.push(JSON.parse(blob.parts[0])); return 'blob:rollback'; },
    revokeObjectURL: function () {}
  },
  setTimeout: function (revoke) { revoke(); },
  document: { addEventListener: function () {}, createElement: function (tag) {
    var node = makeNode();
    if (tag === 'a') node.click = function () { downloads.push(node.download); };
    return node;
  } }
};
vm.runInNewContext(asset('ui/lgsettings.js') + '\n' + asset('ui/picture.js') + '\npictureWritable = true; lastPictureInputs = null;', context);

assert.strictEqual(context.pictureImportChange({ key: 'colorTemperature', title: 'Colour temperature', from: -50, to: -45 }),
  'Colour temperature: Warm 50 → Warm 45');
assert.strictEqual(context.pictureImportChange({ key: 'tint', title: 'Tint', from: 2, to: 0 }), 'Tint: G2 → 0');

var dim = { input: 'hdmi4', pictureMode: 'cinema', dynamicRange: 'sdr' };
var file = { format: 'glasshouse-picture-settings', version: 1, dimension: dim, settings: { contrast: 52 } };
var change = { title: 'Contrast', from: 50, to: 52 };
var input = context.q('pic-import-file');
input.files = [{ size: 100, text: function () { return Promise.resolve(JSON.stringify(file)); } }];
var diff = context.q('pic-import-diff');
var actions = context.q('pic-import-actions');
var status = context.q('pic-import-status');
var preview = { ok: true, dimension: dim, changes: [change],
  skipped: [{ key: '<b>unknown</b>', reason: 'outside' }], confirmation: 'one-use-preview' };

function batchPreview(pack, selected, confirmation) {
  var modes = { filmmaker: 'filmMaker', cinema: 'hdrCinema', vivid: 'dolbyHdrVivid' };
  var ranges = { sdr: 'sdr', hdr: 'hdr', dolbyVision: 'dolbyHdr' };
  return {
    ok: true, confirmation: confirmation,
    dimension: { input: 'default', pictureMode: 'filmMaker', dynamicRange: 'sdr' },
    packProfiles: pack.profiles.map(function (profile, index) {
      return { id: profile.id, title: profile.title, selected: selected.indexOf(profile.id) >= 0, active: index === 0 };
    }),
    batchProfiles: pack.profiles.filter(function (profile) { return selected.indexOf(profile.id) >= 0; }).map(function (profile) {
      return { id: profile.id, title: profile.title,
        dimension: { input: 'default', pictureMode: modes[profile.target.mode], dynamicRange: ranges[profile.target.signal] },
        changes: confirmation ? [change] : [], skipped: [], unchanged: [] };
    })
  };
}

response = preview;
context.previewPictureImport(input).then(function () {
  assert.strictEqual(input.disabled, false);
  assert.strictEqual(actions.hidden, false);
  assert.strictEqual(diff.children[0].textContent, 'Contrast: 50 → 52');
  assert.ok(diff.children[1].textContent.indexOf('<b>unknown</b>') >= 0, 'untrusted keys are displayed as text');
  assert.ok(status.textContent.indexOf('HDMI 4 · cinema · SDR') >= 0);
  assert.deepEqual(requests[0], { url: '/api/picture/import/preview', body: file, method: 'POST' });
  assert.strictEqual(requests.length, 1, 'selecting the file never applies it');
  context.clearPictureImport();
  return context.applyPictureImport();
}).then(function () {
  assert.strictEqual(actions.hidden, true);
  assert.strictEqual(requests.length, 1, 'cancel clears confirmation');
  return context.previewPictureImport(input);
}).then(function () {
  response = { ok: false, error: 'Profile changed', applied: [change],
    failed: { title: 'Brightness' }, uncertain: true, remaining: [{ title: 'Gamma' }] };
  var pending = context.applyPictureImport();
  context.applyPictureImport();
  assert.strictEqual(input.disabled, true);
  return pending;
}).then(function () {
  assert.strictEqual(requests.length, 3, 'confirmation is sent only once even on a double click');
  assert.deepEqual(requests[2], { url: '/api/picture/import/apply', body: { confirmation: 'one-use-preview' }, method: 'POST' });
  assert.strictEqual(status.textContent, 'Profile changed');
  assert.strictEqual(diff.children[0].textContent, 'Applied: Contrast: 50 → 52');
  assert.strictEqual(diff.children[1].textContent, 'Brightness: check the value on the TV.');
  assert.strictEqual(diff.children[2].textContent, 'Gamma: not attempted.');
  response = { ok: true, dimension: dim, changes: [], skipped: [] };
  return context.previewPictureImport(input);
}).then(function () {
  assert.strictEqual(actions.hidden, true);
  assert.ok(status.textContent.indexOf('No supported values to change') === 0);
  input.files[0].text = function () { return Promise.resolve('{'); };
  return context.previewPictureImport(input);
}).then(function () {
  assert.strictEqual(requests.length, 4, 'invalid JSON did not reach the server');
  assert.ok(status.textContent.indexOf('Choose a valid JSON file') === 0);
  input.files[0].text = function () { return Promise.resolve(JSON.stringify(g3Pack)); };
  response = batchPreview(g3Pack, [g3Pack.profiles[0].id], 'single-pack-preview');
  return context.previewPictureImport(input);
}).then(function () {
  assert.deepEqual(requests[4], { url: '/api/picture/import/preview', body: g3Pack, method: 'POST' });
  assert.ok(diff.children[0].textContent.indexOf('G3 Films SDR Filmmaker · apps · filmMaker · SDR') >= 0);
  assert.strictEqual(actions.hidden, false);
  assert.strictEqual(requests.length, 5, 'the pack only previews');
  input.files[0].text = function () { return Promise.resolve(JSON.stringify(g3Films)); };
  response = batchPreview(g3Films, g3Films.profiles.map(function (row) { return row.id; }), 'three-profiles');
  return context.previewPictureImport(input);
}).then(function () {
  var rows = context.q('pic-pack-profiles').children;
  assert.strictEqual(rows.length, 3);
  assert.strictEqual(rows[1].children[1].textContent, ' · Included in the preview');
  assert.strictEqual(diff.children.length, 3, 'one diff covers all checked profiles, including inactive profiles');
  var checkbox = rows[0].children[0].children[0];
  assert.strictEqual(checkbox.type, 'checkbox');
  assert.strictEqual(checkbox.checked, true);
  checkbox.checked = false;
  response = batchPreview(g3Films, [g3Films.profiles[1].id, g3Films.profiles[2].id], 'two-profiles');
  var rerender = checkbox.change();
  assert.strictEqual(actions.hidden, true, 'the old confirmation disappears while previewing the new selection');
  return rerender;
}).then(function () {
  assert.deepEqual(requests[6].body.selectedProfiles, [g3Films.profiles[1].id, g3Films.profiles[2].id]);
  assert.strictEqual(diff.children.length, 2);
  assert.ok(diff.children[0].textContent.indexOf('G3 Films HDR Cinema') >= 0);
  assert.ok(diff.children[1].textContent.indexOf('G3 Films Dolby Vision Vivid') >= 0);
  assert.strictEqual(context.q('pic-import-apply').textContent, 'Apply selected profiles');
  var ids = [g3Films.profiles[1].id, g3Films.profiles[2].id];
  response = { ok: true, completedProfiles: ids, applied: [change], skipped: [
    { key: 'gamma', reason: 'signal', dimension: { dynamicRange: 'hdr' } },
    { key: 'colorGamut', reason: 'signal', dimension: { dynamicRange: 'hdr' } },
    { key: 'realCinema', reason: 'signal', dimension: { dynamicRange: 'dolbyHdr' } }
  ] };
  var pending = context.applyPictureImport();
  context.applyPictureImport();
  return pending;
}).then(function () {
  assert.deepEqual(requests[7], { url: '/api/picture/import/apply', body: { confirmation: 'two-profiles' }, method: 'POST' });
  assert.strictEqual(requests.length, 8, 'one confirmation applies the whole selection exactly once');
  assert.strictEqual(context.q('pic-pack-profiles').children[0].children[1].textContent, ' · Excluded');
  assert.strictEqual(context.q('pic-pack-profiles').children[1].children[1].textContent, ' · Applied in this session');
  assert.strictEqual(context.q('pic-pack-profiles').children[2].children[1].textContent, ' · Applied in this session');
  assert.strictEqual(context.q('pic-pack').hidden, false);
  assert.strictEqual(diff.children.length, 1, 'deferred options stay out of the list of applied settings');
  assert.ok(status.textContent.indexOf('HDR10 / Dolby Vision') !== -1);
  assert.strictEqual((status.textContent.match(/HDR10/g) || []).length, 1);
  var dolby = { input: 'default', pictureMode: 'dolbyHdrVivid', dynamicRange: 'dolbyHdr' };
  response = batchPreview(g3Films, [g3Films.profiles[1].id, g3Films.profiles[2].id], null);
  response.dimension = dolby;
  context.observedPicture = { available: true, rows: [], dimension: dolby, writable: true };
  vm.runInContext('pictureShown = JSON.stringify([[], observedPicture.dimension, true]);', context);
  context.renderPicture(context.observedPicture, true);
  return new Promise(function (resolve) { setImmediate(resolve); });
}).then(function () {
  assert.deepEqual(requests[8].body.selectedProfiles, [g3Films.profiles[1].id, g3Films.profiles[2].id]);
  assert.strictEqual(actions.hidden, true, 'polling refreshes the preview without re-enabling an excluded profile');
  assert.strictEqual(context.q('pic-pack-profiles').children[0].children[0].children[0].checked, false);
  var modeSwitch = context.q('pic-pack-temporary-switch');
  assert.strictEqual(modeSwitch.checked, false);
  modeSwitch.checked = true;
  response = batchPreview(g3Films, [g3Films.profiles[1].id, g3Films.profiles[2].id], 'conditional-preview');
  response.batchProfiles[0].changes = [];
  response.batchProfiles[0].liveChanges = [{ key: 'gamma', title: 'Gamma', from: 'low', to: 'medium', switchMode: true }];
  response.batchProfiles[1].changes = [];
  response.batchProfiles[1].skipped = [{ key: 'gamma', title: 'Gamma', reason: 'signal' }];
  return context.previewPicturePackSelection();
}).then(function () {
  assert.strictEqual(requests[9].body.temporarySwitch, true);
  assert.strictEqual(requests[9].url, '/api/picture/import/preview');
  assert.ok(diff.children[0].textContent.indexOf('check after switching modes') !== -1);
  assert.strictEqual(diff.children.length, 1);
  assert.ok(status.textContent.indexOf('After confirmation, Glasshouse applies each setting if the target mode allows it.') === 0);
  assert.ok(status.textContent.indexOf('Play content for each remaining signal (Dolby Vision)') !== -1);
  response = { ok: false, error: 'Setting refused', restoreError: 'Original mode could not be verified' };
  return context.applyPictureImport();
}).then(function () {
  assert.deepEqual(requests[10].body, { confirmation: 'conditional-preview' });
  assert.strictEqual(requests.length, 11);
  assert.strictEqual(status.textContent, 'Setting refused');
  assert.strictEqual(diff.children[0].textContent, 'Original mode could not be verified');
  context.showPictureBatchPreview(batchPreview(g3Films, [g3Films.profiles[1].id, g3Films.profiles[2].id], null));
  assert.strictEqual(status.textContent, 'The selected profiles already match this pack.');
  assert.strictEqual(diff.children.length, 2);
  context.clearPictureImport();
  assert.strictEqual(context.q('pic-pack-temporary-switch').checked, false);
  response = { ok: true, dimension: { input: 'default', pictureMode: 'cinema', dynamicRange: 'sdr' },
    changes: [{ key: 'truMotionMode', title: 'TruMotion', appId: 'example.litefin', from: 'cinemaClear', to: 'natural' }],
    skipped: [], confirmation: 'trumotion-preview' };
  return context.showPictureImportPreview(file);
}).then(function () {
  assert.ok(status.textContent.indexOf('TruMotion can be shared by apps using this input and picture mode.') !== -1);
  assert.strictEqual(diff.children[0].textContent, 'TruMotion: cinemaClear → natural');
  assert.strictEqual(actions.hidden, false);
  context.clearPictureImport();
  var webos = require('../docs/picture-packs/g3-apps-webos.json');
  input.files = [{ size: 100, text: function () { return Promise.resolve(JSON.stringify(webos)); } }];
  response = batchPreview(webos, [webos.profiles[1].id, webos.profiles[2].id], 'hdr-preview');
  response.bySignal = true;
  response.dimension = { input: 'default', pictureMode: 'hdrFilmMaker', dynamicRange: 'hdr' };
  response.batchProfiles[0].changes = [{ key: 'sharpness', title: 'Sharpness', from: 11, to: 14 }];
  response.batchProfiles[0].liveChanges = [{ key: 'truMotionMode', title: 'TruMotion', from: 'off', to: 'cinemaClear', switchMode: true }];
  response.batchProfiles[1].changes = [];
  response.batchProfiles[1].skipped = [{ key: 'truMotionMode', title: 'TruMotion', reason: 'signal' }];
  return context.previewPictureImport(input);
}).then(function () {
  assert.strictEqual(context.q('pic-import-backup').hidden, false);
  assert.ok(status.textContent.indexOf('Keep the same app open.') !== -1);
  var requestCount = requests.length;
  context.downloadPicturePackBackup();
  assert.strictEqual(requests.length, requestCount, 'downloading a backup makes no write request');
  assert.deepEqual(downloads[0].profiles.map(function (profile) { return [profile.id, profile.settings]; }), [
    ['webos-hdr-cinema', { sharpness: 11, truMotionMode: 'off' }]
  ]);
  assert.ok(/^glasshouse-picture-rollback-hdr-.*[.]json$/.test(downloads[1]));
  context.clearPicturePreview();
  assert.strictEqual(context.q('pic-import-backup').hidden, true);
  console.log('Picture import UI previews before confirmation, supports cancel, and reports partial results.');
}).catch(function (error) {
  console.error(error.stack || error);
  process.exit(1);
});
