// The Picture tab: LG's picture settings for the picture on screen, grouped as
// LG's own Picture menu groups them. Which settings show, their choices and
// their ranges are the TV's; a setting the TV lacks or hides is left out.
let pictureTimer = null;
let pictureRevision = 0;
let pictureShown = '';

function picturePolling(on) {
  clearTimeout(pictureTimer);
  pictureTimer = null;
  if (on) pictureTimer = setTimeout(() => loadPicture(true), 5000);
}

// The sections in LG's order. White balance and colour management are folded,
// as the calibration they are.
const PICTURE_GROUPS = [
  ['brightness', () => t('pic.brightness', 'Brightness')],
  ['colour', () => t('pic.colour', 'Colour')],
  ['clarity', () => t('pic.clarity', 'Clarity')],
  ['motion', () => t('pic.motion', 'Motion')],
  ['aspect', () => t('pic.aspect', 'Aspect ratio')]
];
const CMS_COLOURS = ['red', 'green', 'blue', 'cyan', 'magenta', 'yellow'];

// The input LG keeps these settings for, as the TV names it.
function pictureInput(dim, inputs) {
  const input = dim && dim.input;
  const port = /^hdmi(\d)$/.exec(input || '');
  if (port) {
    const name = (inputs || {})[input];
    return name && name.replace(/\s/g, '').toLowerCase() !== input ? name : 'HDMI ' + port[1];
  }
  if (input === 'default') return t('pic.input.apps', 'apps');
  if (input === 'dtv' || input === 'atv' || input === 'tv') return t('pic.input.tv', 'TV channels');
  return input || t('pic.input.unknown', 'this input');
}

function pictureRange(range) {
  return ({ sdr: 'SDR', hdr: 'HDR', hlg: 'HLG', dolbyHdr: 'Dolby Vision', technicolorHdr: 'Technicolor HDR' })[range] || range || '';
}

async function loadPicture(fromPoll) {
  clearTimeout(pictureTimer);
  pictureTimer = null;
  const revision = ++pictureRevision;
  try {
    const res = await fetch(api('/api/picture'), { cache: 'no-store' });
    const d = await res.json();
    if (!res.ok || !d || d.ok === false) throw new Error((d && d.error) || t('common.unknownError', 'unknown error'));
    if (revision !== pictureRevision) return;
    renderPicture(d, fromPoll === true);
    pictureError('');
  } catch (e) {
    if (revision === pictureRevision && fromPoll !== true) {
      pictureError(e.message);
      if (q('pic-export-table')) q('pic-export-table').hidden = true;
    }
  } finally {
    if (revision === pictureRevision && activeTab === 'picture') picturePolling(true);
  }
}

function pictureError(message) {
  const el = q('pic-error');
  el.innerHTML = message ? `<b>${esc(t('pic.readFailed', 'The TV’s picture settings could not be read.'))}</b>${esc(sentence(message))}` : '';
  el.hidden = !message;
}

async function downloadPicture() {
  const button = q('pic-export');
  if (button.disabled) return;
  button.disabled = true;
  pictureError('');
  try {
    const res = await fetch(api('/api/picture/export'), { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || data.format !== 'glasshouse-picture-settings' || data.version !== 1) {
      throw new Error(data.error || t('common.unknownError', 'unknown error'));
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    // The input and mode tell apart several exports from one day.
    const part = v => String(v || '').replace(/^com\.webos\.app\./, '').replace(/[^A-Za-z0-9_-]+/g, '');
    const dim = data.dimension || {};
    a.download = ['glasshouse-picture', part(dim.input), part(dim.pictureMode), data.created.slice(0, 10)].filter(Boolean).join('-') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (e) {
    pictureError(e.message);
  } finally {
    button.disabled = false;
  }
}

let pictureImportConfirmation = null;
let pictureImportPack = null;
let picturePackBackup = null;

function clearPicturePreview() {
  pictureImportConfirmation = null;
  picturePackBackup = null;
  q('pic-import-backup').hidden = true;
  q('pic-import-actions').hidden = true;
  pictureImportResult('', []);
}

function clearPictureImport() {
  clearPicturePreview();
  pictureImportPack = null;
  q('pic-import-file').value = '';
  q('pic-pack-profiles').textContent = '';
  q('pic-pack-temporary-switch').checked = false;
  q('pic-pack').hidden = true;
}

function cancelPictureImport() {
  if (pictureImportPack) clearPicturePreview();
  else clearPictureImport();
}

function picturePackScope(dim) {
  return JSON.stringify([dim.input, dim.pictureMode, dim.dynamicRange, dim._3dStatus || null]);
}

function picturePackProfileStatus(entry) {
  if (!entry.checkbox.checked) return t('pic.packExcluded', 'Excluded');
  if (pictureImportPack.applied.has(entry.id)) return t('pic.packApplied', 'Applied in this session');
  if (entry.active) return t('pic.packActive', 'Active');
  return entry.planned ? t('pic.packPlanned', 'Included in the preview') : t('pic.packSelected', 'Selected');
}

function showPicturePackProfiles(profiles, groups) {
  const pack = pictureImportPack;
  if (!pack.entries.length) {
    const list = q('pic-pack-profiles');
    pack.entries = profiles.map(profile => {
      const row = document.createElement('div');
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = profile.selected;
      checkbox.addEventListener('change', previewPicturePackSelection);
      label.appendChild(checkbox);
      const title = document.createElement('span');
      title.textContent = profile.title;
      label.appendChild(title);
      row.appendChild(label);
      const status = document.createElement('span');
      status.className = 'prot-desc';
      row.appendChild(status);
      list.appendChild(row);
      return { id: profile.id, checkbox, status, active: profile.active };
    });
  }
  pack.entries.forEach(entry => {
    const profile = profiles.find(row => row.id === entry.id);
    entry.active = profile.active;
    entry.planned = groups.some(group => group.id === entry.id);
    entry.checkbox.checked = profile.selected;
    entry.status.textContent = ' · ' + picturePackProfileStatus(entry);
  });
  q('pic-pack').hidden = false;
}

function lockPictureImport(locked) {
  q('pic-import-file').disabled = locked;
  q('pic-pack').disabled = locked;
}

function selectAllPicturePackProfiles() {
  if (!pictureImportPack || q('pic-import-file').disabled) return;
  pictureImportPack.entries.forEach(entry => { entry.checkbox.checked = true; });
  previewPicturePackSelection();
}

async function previewPicturePackSelection() {
  if (!pictureImportPack || q('pic-import-file').disabled) return;
  const pack = pictureImportPack;
  const selectedProfiles = pack.entries.filter(entry => entry.checkbox.checked).map(entry => entry.id);
  lockPictureImport(true);
  try {
    await showPictureImportPreview({ pack: pack.file, selectedProfiles,
      temporarySwitch: q('pic-pack-temporary-switch').checked });
  } catch (e) {
    pictureImportResult(e.message, []);
  } finally {
    lockPictureImport(false);
  }
}

function pictureImportResult(message, lines) {
  const status = q('pic-import-status');
  status.textContent = message;
  status.hidden = !message;
  const list = q('pic-import-diff');
  list.textContent = '';
  lines.forEach(line => {
    const item = document.createElement('li');
    item.textContent = line;
    list.appendChild(item);
  });
  list.hidden = !lines.length;
}

function pictureImportChange(change) {
  const display = value => {
    if (typeof value === 'number' && change.key === 'colorTemperature') return lgsNumber(-50, value, 'temperature');
    if (typeof value === 'number' && change.key === 'tint') return lgsNumber(-50, value, 'tint');
    return value === true ? t('common.on', 'On') : value === false ? t('common.off', 'Off') : String(value);
  };
  return t('pic.importChange', '{setting}: {before} → {after}',
    { setting: change.title, before: display(change.from), after: display(change.to) });
}

async function pictureImportRequest(action, data) {
  const response = await fetch(api('/api/picture/import/' + action), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  return response.json();
}

function pictureImportSkip(row) {
  const reasons = {
    outside: () => t('pic.importOutside', 'outside the supported picture adjustments'),
    unavailable: () => t('pic.importUnavailable', 'unavailable in this picture profile'),
    value: () => t('pic.importValue', 'unsupported value'),
    restore: () => t('pic.packRestoreValueUnavailable', 'the original value is no longer offered'),
    app: () => t('pic.importAppMismatch', 'open the app recorded in the export'),
    input: () => t('pic.packWaitInput', 'open the matching input'),
    packApp: () => t('pic.packOpenApp', 'open a webOS app and preview again'),
    switchDisabled: () => t('pic.packSwitchDisabled', 'temporary switch disabled')
  };
  return t('pic.importSkipped', '{setting}: skipped ({reason})',
    { setting: row.title || row.key, reason: reasons[row.reason]() });
}

function pictureImportLines(plan) {
  const lines = plan.changes.map(pictureImportChange);
  (plan.liveChanges || []).forEach(change => lines.push(change.switchMode
    ? t('pic.packConditionalSwitch', '{change} (check after switching modes)', { change: pictureImportChange(change) })
    : t('pic.packConditionalActive', '{change} (check availability before writing)', { change: pictureImportChange(change) })));
  plan.skipped.filter(row => row.reason !== 'signal').forEach(row => lines.push(pictureImportSkip(row)));
  return lines;
}

function pictureImportScopeLabel(dim) {
  return t('pic.importProfile', '{input} · {mode} · {range}',
    { input: pictureInput(dim, lastPictureInputs), mode: dim.pictureMode, range: pictureRange(dim.dynamicRange) });
}

function pendingPictureSignals(rows) {
  const signals = Array.from(new Set(rows.filter(row => row.reason === 'signal').map(row => {
    const range = row.dimension.dynamicRange;
    return range === 'hdr' ? 'HDR10' : pictureRange(range);
  })));
  return signals.length ? t('pic.packPlaySignals',
    'Play content for each remaining signal ({signals}) on the matching input. For each signal, preview and confirm the available changes for all selected profiles.',
    { signals: signals.join(' / ') }) : '';
}

function showPictureBatchPreview(result) {
  const lines = [];
  const skipped = [];
  result.batchProfiles.forEach(group => {
    const target = group.title + ' · ' + pictureImportScopeLabel(group.dimension);
    const changes = pictureImportLines(group);
    group.skipped.forEach(row => skipped.push({ ...row, dimension: group.dimension }));
    if (!changes.length && !group.skipped.length) changes.push(t('pic.packNoProfileChanges', 'No changes'));
    changes.forEach(change => lines.push(target + ' · ' + change));
  });
  const conditional = result.batchProfiles.some(group => (group.liveChanges || []).length) ||
    skipped.some(row => row.reason === 'signal' || row.reason === 'input' || row.reason === 'switchDisabled');
  let message = result.confirmation ? t('pic.packReview', 'Review the changes for the selected profiles before applying.')
    : t('pic.packNothing', 'No supported changes for the selected profiles.');
  if (!result.confirmation && result.batchProfiles.length && !skipped.length) {
    message = t('pic.packMatches', 'The selected profiles already match this pack.');
  }
  if (conditional) {
    message = result.confirmation
      ? t('pic.packApplyAvailable', 'After confirmation, Glasshouse applies each setting if the target mode allows it.')
      : t('pic.packNoneAvailable', 'No changes available in the current context.');
  }
  if (result.bySignal) message += ' ' + t('pic.packTruMotionScope',
    'Keep the same app open. TruMotion can be shared by apps using this input and picture mode.');
  const pending = pendingPictureSignals(skipped);
  if (pending) message += ' ' + pending;
  if (skipped.some(row => row.reason === 'input')) {
    message += ' ' + t('pic.packPreviewAgain', 'For settings that are waiting, open the matching input and signal, then preview again.');
  }
  pictureImportResult(message, lines);
  q('pic-import-apply').textContent = t('pic.packApply', 'Apply selected profiles');
}

function preparePicturePackBackup(file, groups, signal) {
  const profiles = groups.flatMap(group => {
    const changes = group.changes.concat(group.liveChanges || []);
    if (!changes.length) return [];
    const source = file.profiles.find(profile => profile.id === group.id);
    return [{ id: group.id, title: source.title, target: source.target,
      settings: Object.fromEntries(changes.map(change => [change.key, change.from])) }];
  });
  const timestamp = new Date().toISOString();
  return { format: file.format, version: file.version, title: file.title, profiles,
    filename: 'glasshouse-picture-rollback-' + signal + '-' + timestamp.replace(/[:.]/g, '-') + '.json' };
}

function downloadPicturePackBackup() {
  if (!picturePackBackup || !pictureImportConfirmation) return;
  const { filename, ...file } = picturePackBackup;
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function showPictureImportPreview(data) {
  clearPicturePreview();
  pictureImportResult(t('pic.importReading', 'Checking the picture settings…'), []);
  const result = await pictureImportRequest('preview', data);
  if (pictureImportPack && result.packProfiles) {
    showPicturePackProfiles(result.packProfiles, result.batchProfiles || []);
    if (result.dimension) pictureImportPack.scope = picturePackScope(result.dimension);
  }
  if (!result.ok) throw new Error(result.error);
  if (result.batchProfiles) {
    showPictureBatchPreview(result);
    if (result.bySignal && result.confirmation && pictureImportPack) {
      picturePackBackup = preparePicturePackBackup(pictureImportPack.file, result.batchProfiles, result.dimension.dynamicRange);
      q('pic-import-backup').hidden = false;
    }
  } else {
    const profile = pictureImportScopeLabel(result.dimension);
    let message = result.confirmation ? t('pic.importReview', 'Review the changes for {profile} before applying.', { profile })
      : t('pic.importNothing', 'No supported values to change for {profile}.', { profile });
    if (result.changes.some(change => change.key === 'truMotionMode' && change.appId)) {
      message += ' ' + t('pic.importTruMotionScope',
        'TruMotion can be shared by apps using this input and picture mode. Keep the app recorded in the export on screen.');
    }
    pictureImportResult(message, pictureImportLines(result));
    q('pic-import-apply').textContent = t('pic.importApply', 'Apply changes');
  }
  pictureImportConfirmation = result.confirmation || null;
  q('pic-import-actions').hidden = !pictureImportConfirmation;
}

async function previewPictureImport(input) {
  if (!input.files.length || input.disabled) return;
  const file = input.files[0];
  clearPictureImport();
  lockPictureImport(true);
  try {
    let data;
    try {
      if (file.size > 65536) throw new Error();
      data = JSON.parse(await file.text());
    } catch (e) {
      throw new Error(t('pic.importBadFile', 'Choose a valid JSON file no larger than 64 KiB.'));
    }
    if (data && data.format === 'glasshouse-picture-pack') {
      pictureImportPack = { file: data, entries: [], applied: new Set(), scope: null };
    }
    await showPictureImportPreview(data);
  } catch (e) {
    pictureImportResult(e.message, []);
  } finally {
    lockPictureImport(false);
  }
}

async function applyPictureImport() {
  if (!pictureImportConfirmation || !pictureWritable) return;
  const confirmation = pictureImportConfirmation;
  pictureImportConfirmation = null;
  q('pic-import-actions').hidden = true;
  const pack = pictureImportPack;
  lockPictureImport(true);
  pictureImportResult(t('pic.importApplying', 'Applying picture settings…'), []);
  try {
    const result = await pictureImportRequest('apply', { confirmation });
    if (pack) {
      (result.completedProfiles || []).forEach(id => pack.applied.add(id));
      pack.entries.forEach(entry => {
        entry.status.textContent = ' · ' + picturePackProfileStatus(entry);
      });
    }
    const inProfile = (change, text) => change.profileTitle ? change.profileTitle + ' · ' + text : text;
    const lines = (result.applied || []).map(change => inProfile(change,
      t('pic.importAppliedRow', 'Applied: {change}', { change: pictureImportChange(change) })));
    if (result.failed) {
      lines.push(inProfile(result.failed, result.uncertain
        ? t('pic.importUncertain', '{setting}: check the value on the TV.', { setting: result.failed.title })
        : t('pic.importFailedRow', '{setting}: change refused.', { setting: result.failed.title })));
    }
    (result.remaining || []).forEach(change => lines.push(inProfile(change,
      t('pic.importRemaining', '{setting}: not attempted.', { setting: change.title }))));
    const skipped = result.skipped || [];
    skipped.filter(row => row.reason !== 'signal').forEach(row => lines.push(inProfile(row, pictureImportSkip(row))));
    if (result.restoredMode) {
      lines.push(t('pic.packModeRestored', 'Original picture mode verified: {mode}', { mode: result.restoredMode }));
    }
    if (result.restoreError) {
      if (pack) pack.scope = null;
      if (result.restoreError !== result.error) lines.push(result.restoreError);
    }
    let message = result.ok ? ((lines.length || skipped.length) && !(result.applied || []).length
      ? t('pic.packNothing', 'No supported changes for the selected profiles.')
      : t('pic.importApplied', 'Picture settings applied and verified.')) : result.error;
    const pending = result.ok && pendingPictureSignals(skipped);
    if (pending) message += ' ' + pending;
    pictureImportResult(message, lines);
  } catch (e) {
    pictureImportResult(t('pic.importLost', 'The result could not be read. Check the current values before previewing again.'), []);
  } finally {
    lockPictureImport(false);
    if (activeTab === 'picture') loadPicture(false);
  }
}

// The tab is shown only where the TV offers picture settings, as the Game tab
// is only where it has a Game Optimizer.
async function checkPictureTab() {
  let d;
  try { d = await (await fetch(api('/api/picture'), { cache: 'no-store' })).json(); } catch (e) { return; }
  setPictureAvailable(!!(d && d.available));
}

function setPictureAvailable(on) {
  if (q('tab-btn-picture')) q('tab-btn-picture').hidden = !on;
  if (!on && activeTab === 'picture') showTab('control');
}

function renderPicture(d, fromPoll) {
  setPictureAvailable(d.available !== false);
  if (d.available === false) return;
  if (d.writable && pictureImportPack && pictureImportPack.scope && d.dimension &&
      pictureImportPack.scope !== picturePackScope(d.dimension)) previewPicturePackSelection();
  // A poll that finds nothing new leaves the page alone, and one that does
  // waits while a control is in use, so a slider is not redrawn under a drag.
  const shown = JSON.stringify([d.rows, d.dimension, d.writable]);
  if (fromPoll && shown === pictureShown) return;
  if (fromPoll && document.activeElement && document.activeElement.closest('#picpane select, #picpane input')) return;
  pictureShown = shown;
  pictureWritable = !!d.writable;
  lastPictureDim = d.dimension || {};
  lastPictureInputs = d.inputs || null;

  const rows = d.rows || [];
  // Shown once the settings are on the page, not alone while they load.
  if (q('pic-export-table')) q('pic-export-table').hidden = !rows.length;
  if (q('pic-import')) {
    if (!d.writable && pictureImportConfirmation) clearPictureImport();
    q('pic-import').hidden = !d.writable;
  }
  // Reset only where it would change something the tab shows, and can.
  if (q('pic-reset-row')) q('pic-reset-row').hidden = !d.writable || !rows.some(r => r.def !== undefined);
  const mode = rows.find(r => r.id === 'pictureMode');
  const dim = d.dimension || {};
  q('pic-now').hidden = !mode;
  if (mode) {
    const name = (mode.choices.find(c => c.value === mode.value) || {}).label || mode.value;
    q('pic-mode').textContent = name;
    const range = pictureRange(dim.dynamicRange);
    q('pic-scope').textContent = range
      ? t('pic.scope', 'For {input}, in {range}. The TV keeps these settings for each input and picture mode, so they change with what is on screen.', { input: pictureInput(dim, d.inputs), range })
      : t('pic.scopeNoRange', 'For {input}. The TV keeps these settings for each input and picture mode, so they change with what is on screen.', { input: pictureInput(dim, d.inputs) });
    q('pic-mode-ctl').innerHTML = lgsControl(mode).replace(/<select\b/, '<select aria-label="' + esc(mode.title) + '"');
  }

  // Options of the mode itself, such as Filmmaker Mode's auto start, under it.
  const extra = rows.filter(r => r.group === 'mode' && r.id !== 'pictureMode');
  let html = extra.length ? '<div class="prot-table pic-extra">' + extra.map(pictureRow).join('') + '</div>' : '';
  PICTURE_GROUPS.forEach(([group, title]) => {
    const list = rows.filter(r => r.group === group);
    if (!list.length) return;
    // Settings the mode or the picture rule out are greyed, and said so once
    // under the heading rather than on each of them.
    const off = list.some(pictureOff);
    html += '<div class="pv-sec pic-sec">' + esc(title()) + '</div>' +
      (off ? '<div class="sub pic-off-note">' + esc(t('pic.offNote', 'Greyed out: not available in the current picture mode, or for what is on screen.')) + '</div>' : '') +
      '<div class="prot-table">' + list.map(pictureRow).join('') + '</div>';
  });
  const wb = rows.filter(r => r.group === 'whiteBalance' && r.type !== 'points');
  const points = rows.find(r => r.type === 'points');
  if (wb.length) {
    html += '<details class="pv-d pic-fold" data-fold="wb"><summary><span class="pic-fold-t"><span>' + esc(t('pic.whiteBalance', 'White balance')) + '</span>' +
      '<span class="pv-sub">' + esc(t('pic.whiteBalance.desc', 'Two-point calibration of the white point: gain sets each colour in the bright tones, offset in the dark. Leave at 0 without a meter.')) + '</span></span></summary>' +
      '<div class="prot-table pic-wb">' + wb.map(pictureRow).join('') + '</div>' + (points ? pointsTable(points) : '') +
      (pictureWritable ? wbResetRow() : '') + '</details>';
  }
  const cms = rows.filter(r => r.group === 'cms');
  if (cms.length) html += cmsFold(cms);
  // Keep open folds open across a redraw.
  const open = [...q('pic-groups').querySelectorAll('details[open]')].map(x => x.dataset.fold);
  q('pic-groups').innerHTML = html;
  open.forEach(f => { const x = q('pic-groups').querySelector('details[data-fold="' + f + '"]'); if (x) x.open = true; });
  if (!d.writable) q('picpane').querySelectorAll('button[data-lgs],select[data-lgs],input[data-lgs]').forEach(el => { el.disabled = true; });
}

// Greyed out for the mode or what is on screen, with no reason of its own.
function pictureOff(r) {
  return r.active === false && !r.inactive && r.section === 'picture';
}

/*
 * LG's default for a setting in this picture mode, shown the way the control
 * itself would: a mark under a slider at LG's value, which puts it back when
 * clicked, (default) beside LG's value in a list, and for a switch a line in
 * its description where it differs.
 * Nothing changes colour, as a setting moved from LG's value is not a fault.
 */
let pictureWritable = false;
function pictureDefaultShown(r) {
  if (r.type === 'switch') return r.def ? t('common.on', 'On') : t('common.off', 'Off');
  if (r.type === 'choice') return ((r.choices || []).find(c => c.value === r.def) || { label: String(r.def) }).label;
  return lgsNumber(r.min, r.def, r.track || 'signed');
}
// A choice's list with LG's value named as the default.
function pictureWithDefault(r) {
  if (r.def === undefined || r.type !== 'choice' || !r.choices) return r;
  return Object.assign({}, r, { choices: r.choices.map(c => c.value === r.def
    ? { value: c.value, label: t('pic.defaultOption', '{value} (default)', { value: c.label }) } : c) });
}
// The control's HTML with LG's default added: after any aria-label, which goes
// on the control's first select or button.
function pictureDefaultMark(r, html, setTo) {
  if (r.def === undefined) return html;
  const label = t('pic.defaultIs', 'Default value: {value}', { value: pictureDefaultShown(r) });
  if (r.type === 'switch') {
    // A switch has no scale to mark, so where it differs from LG's value, its description says so.
    if (r.on === r.def) return html;
    return html.replace('<div class="prot-desc">' + esc(r.desc), '<div class="prot-desc">' + esc(r.desc) + ' <span class="pic-def-note">' + esc(label) + '.</span>');
  }
  if (r.type !== 'number' || !(r.max > r.min) || r.def < r.min || r.def > r.max) return html;
  const at = (r.def - r.min) / (r.max - r.min);
  const style = ' style="--at:' + at.toFixed(4) + '"';
  const tick = pictureWritable && r.active !== false
    ? '<button type="button" class="pic-tick"' + style + ' data-lgs-def="' + esc(r.id) + '" data-def="' + esc(JSON.stringify(setTo === undefined ? r.def : setTo)) + '"' +
      ' title="' + esc(label + '. ' + t('pic.defaultSet', 'Put back LG’s default')) + '" aria-label="' + esc(r.title + ': ' + label + '. ' + t('pic.defaultSet', 'Put back LG’s default')) + '"></button>'
    : '<span class="pic-tick"' + style + ' title="' + esc(label) + '"></span>';
  return html.replace(/(<input type="range"[^>]*>)/, '<span class="pic-rng">$1' + tick + '</span>');
}
document.addEventListener('click', e => {
  const b = e.target.closest('#picpane button[data-lgs-def]');
  if (!b) return;
  e.preventDefault();
  b.disabled = true;
  const value = JSON.parse(b.dataset.def);
  const el = { dataset: { lgs: b.dataset.lgsDef }, closest: () => q('pic-groups') };
  setLgs(el, value);
});

// The Reset in LG's Picture menu: every setting of this picture mode, for this
// input, back to LG's.
async function resetPicture() {
  const button = q('pic-reset');
  if (button.disabled) return;
  const mode = q('pic-mode').textContent;
  if (!confirm(t('pic.resetConfirm', 'Reset {mode} to LG’s default settings?\n\nEvery picture setting of {mode} for {input} goes back to how LG set it. Other inputs and picture modes, and the aspect ratio, stay as they are. This cannot be undone.',
    { mode, input: pictureInput(lastPictureDim, lastPictureInputs) }))) return;
  button.disabled = true;
  // sendCommand shows a refusal, such as an ISF-locked mode, as it does any other.
  await sendCommand('pictureReset');
  button.disabled = false;
  loadPicture();
}
// The Reset in LG's White Balance menu, at the end of the fold.
function wbResetRow() {
  return '<div class="prot-table pic-wb-reset"><div class="prot-row"><div class="prot-main"><div class="prot-title">' +
    esc(t('pic.wbResetTitle', 'Reset white balance')) + '</div><div class="prot-desc">' +
    esc(t('pic.wbResetDesc', 'Puts the white balance of this picture mode, for this input, back to LG’s defaults, as Reset in LG’s own White Balance menu does.')) +
    '</div></div><div class="prot-status"><button type="button" class="pill idle" id="pic-wb-reset" onclick="resetWhiteBalance()">' +
    esc(t('pic.reset', 'Reset')) + '</button></div></div></div>';
}

async function resetWhiteBalance() {
  const button = q('pic-wb-reset');
  if (!button || button.disabled) return;
  const mode = q('pic-mode').textContent;
  if (!confirm(t('pic.wbResetConfirm', 'Reset the white balance of {mode} to LG’s defaults?\n\nThe method, gain, offset and every point of {mode} for {input} go back to how LG set them. Other inputs and picture modes stay as they are. This cannot be undone.',
    { mode, input: pictureInput(lastPictureDim, lastPictureInputs) }))) return;
  button.disabled = true;
  await sendCommand('whiteBalanceReset');
  button.disabled = false;
  loadPicture();
}
let lastPictureDim = {};
let lastPictureInputs = null;

function pictureRow(r) {
  const off = pictureOff(r);
  // The control stays disabled; the note is the group's, under its heading.
  let html = lgsRow(pictureWithDefault(r));
  if (off) html = html.replace(' ' + esc(lgsInactive(r)), '').replace('<div class="prot-row">', '<div class="prot-row pic-off">');
  html = html.replace(/<(select|button)\b/, '<$1 aria-label="' + esc(r.title) + '"');
  return pictureDefaultMark(r, html);
}

/*
 * Multipoint white balance: a row for each signal level, from the darkest,
 * and a slider for each colour and the brightness the TV keeps at it. LG's
 * default is marked on each, as on the other sliders.
 */
function pointsTable(r) {
  const names = { red: t('pic.cms.red', 'Red'), green: t('pic.cms.green', 'Green'), blue: t('pic.cms.blue', 'Blue'),
    luminance: t('pic.cms.luminance', 'Luminance') };
  const off = r.active === false;
  // HDR methods name their points by code value rather than a percentage.
  const code = r.unit === 'code';
  const cell = (ch, i, level) => {
    const title = code ? t('pic.wb.codeTitle', '{colour} at code value {level}', { colour: names[ch.channel], level })
      : t('pic.wb.pointTitle', '{colour} at {level}%', { colour: names[ch.channel], level });
    const row = { id: r.id, section: 'picture', type: 'number', title, min: ch.min, max: ch.max, value: ch.values[i],
      track: ch.channel === 'luminance' ? undefined : ch.channel, active: off || ch.active === false ? false : undefined,
      def: ch.def ? ch.def[i] : undefined };
    const html = lgsControl(row).replace('<input type="range"', '<input type="range" data-wbp="' + i + ':' + ch.channel + '"');
    return '<div><span class="pic-part">' + esc(names[ch.channel]) + '</span>' +
      pictureDefaultMark(row, html, row.def === undefined ? undefined : { point: i, channel: ch.channel, value: row.def }) + '</div>';
  };
  return '<div class="pic-wbp-t">' + esc(r.title) + '</div><div class="sub pic-wbp-d">' + esc(r.desc) +
    (off ? ' ' + esc(lgsInactive(r)) : '') + '</div>' +
    '<div class="pic-cms pic-wbp' + (off ? ' off' : '') + '" style="--wbp-n:' + r.channels.length + '"><div class="hh">' + esc(code ? t('pic.wb.code', 'Code value') : t('pic.wb.level', 'Signal level')) + '</div>' +
    r.channels.map(ch => '<div class="hh">' + esc(names[ch.channel]) + '</div>').join('') +
    r.levels.map((level, i) => '<div class="in">' + esc(level) + (code ? '' : '%') + '</div>' + r.channels.map(ch => cell(ch, i, level)).join('')).join('') +
    '</div>';
}

// Six colours down, saturation, hue and luminance across, each colour named
// beside its own swatch.
function cmsFold(rows) {
  const parts = [['saturation', t('pic.cms.saturation', 'Saturation')], ['hue', t('pic.cms.hue', 'Hue')], ['luminance', t('pic.cms.luminance', 'Luminance')]];
  const names = { red: t('pic.cms.red', 'Red'), green: t('pic.cms.green', 'Green'), blue: t('pic.cms.blue', 'Blue'),
    cyan: t('pic.cms.cyan', 'Cyan'), magenta: t('pic.cms.magenta', 'Magenta'), yellow: t('pic.cms.yellow', 'Yellow') };
  const colours = CMS_COLOURS.filter(c => rows.some(r => r.cms === c));
  // Colour adjustment, where it switches them on, heads them, with why they are greyed out.
  const gate = rows.find(r => !r.cms);
  const off = rows.find(r => r.cms && r.inactive);
  const head = (gate ? '<div class="prot-table pic-cms-gate">' + pictureRow(gate) + '</div>' : '') +
    (off ? '<div class="sub pic-cms-note">' + esc(lgsInactive(off)) + '</div>' : '');
  // On a phone the columns stack, so each slider carries its own label.
  const cell = (c, part) => {
    const r = rows.find(x => x.cms === c && x.part === part[0]);
    return '<div><span class="pic-part">' + esc(part[1]) + '</span>' + (r ? pictureDefaultMark(r, lgsControl(r)) : '<span class="na">&mdash;</span>') + '</div>';
  };
  return '<details class="pv-d pic-fold" data-fold="cms"><summary><span class="pic-fold-t"><span>' + esc(t('pic.cms', 'Colour management')) + '</span>' +
    '<span class="pv-sub">' + esc(t('pic.cms.desc', 'Adjusts one colour at a time: how strong it is, which way its hue leans, and how bright it is.')) + '</span></span></summary>' +
    head + '<div class="pic-cms' + (off ? ' off' : '') + '"><div class="hh"></div>' + parts.map(p => '<div class="hh">' + esc(p[1]) + '</div>').join('') +
    colours.map(c => '<div class="in"><i class="pic-sw" data-colour="' + c + '"></i>' + esc(names[c]) + '</div>' + parts.map(p => cell(c, p)).join('')).join('') +
    '</div></details>';
}
