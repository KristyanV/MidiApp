/* SMK-25 II workstation: all sound is scheduled against AudioContext.currentTime. */
'use strict';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'smk25ii-workstation-v1';
const SESSIONS_KEY = 'smk25ii-saved-sessions-v1';
const SAMPLE_DB_NAME = 'smk25ii-samples-v1';
let sampleDatabase;
const padColors = ['#ff4e6a','#ff8b4e','#ffd24e','#9df056','#46d9ff','#668cff','#bd68ff','#ff68c4',
  '#ff4e6a','#ff8b4e','#ffd24e','#9df056','#46d9ff','#668cff','#bd68ff','#ff68c4'];
const defaultSounds = ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','High Tom','Mid Tom','Floor Tom','Crash Cymbal',
  'Ride Cymbal','Rimshot','Clap','Bar Chimes','Kick','Snare','Closed Hi-Hat','Open Hi-Hat'];
const soundOptions = ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','High Tom','Mid Tom','Floor Tom','Crash Cymbal','Ride Cymbal','Rimshot','Clap','Bar Chimes','Custom WAV'];
const midiInstrumentNames = [
  'Acoustic Grand Piano','Bright Acoustic Piano','Electric Grand Piano','Honky-tonk Piano','Electric Piano 1','Electric Piano 2','Harpsichord','Clavinet',
  'Celesta','Glockenspiel','Music Box','Vibraphone','Marimba','Xylophone','Tubular Bells','Dulcimer',
  'Drawbar Organ','Percussive Organ','Rock Organ','Church Organ','Reed Organ','Accordion','Harmonica','Tango Accordion',
  'Acoustic Guitar (nylon)','Acoustic Guitar (steel)','Electric Guitar (jazz)','Electric Guitar (clean)','Electric Guitar (muted)','Overdriven Guitar','Distortion Guitar','Guitar Harmonics',
  'Acoustic Bass','Electric Bass (finger)','Electric Bass (pick)','Fretless Bass','Slap Bass 1','Slap Bass 2','Synth Bass 1','Synth Bass 2',
  'Violin','Viola','Cello','Contrabass','Tremolo Strings','Pizzicato Strings','Orchestral Harp','Timpani',
  'String Ensemble 1','String Ensemble 2','Synth Strings 1','Synth Strings 2','Choir Aahs','Voice Oohs','Synth Voice','Orchestra Hit',
  'Trumpet','Trombone','Tuba','Muted Trumpet','French Horn','Brass Section','Synth Brass 1','Synth Brass 2',
  'Soprano Sax','Alto Sax','Tenor Sax','Baritone Sax','Oboe','English Horn','Bassoon','Clarinet',
  'Piccolo','Flute','Recorder','Pan Flute','Blown Bottle','Shakuhachi','Whistle','Ocarina',
  'Lead 1 (square)','Lead 2 (sawtooth)','Lead 3 (calliope)','Lead 4 (chiff)','Lead 5 (charang)','Lead 6 (voice)','Lead 7 (fifths)','Lead 8 (bass + lead)',
  'Pad 1 (new age)','Pad 2 (warm)','Pad 3 (polysynth)','Pad 4 (choir)','Pad 5 (bowed)','Pad 6 (metallic)','Pad 7 (halo)','Pad 8 (sweep)',
  'FX 1 (rain)','FX 2 (soundtrack)','FX 3 (crystal)','FX 4 (atmosphere)','FX 5 (brightness)','FX 6 (goblins)','FX 7 (echoes)','FX 8 (sci-fi)',
  'Sitar','Banjo','Shamisen','Koto','Kalimba','Bag Pipe','Fiddle','Shanai',
  'Tinkle Bell','Agogo','Steel Drums','Woodblock','Taiko Drum','Melodic Tom','Synth Drum','Reverse Cymbal',
  'Guitar Fret Noise','Breath Noise','Seashore','Bird Tweet','Telephone Ring','Helicopter','Applause','Gunshot'
];
const instrumentPresets = {
  piano: { waveform: 'triangle', cutoff: 7200, attack: .005, decay: .6, sustain: .35, release: .8 },
  organ: { waveform: 'sine', cutoff: 6200, attack: .08, decay: .2, sustain: .9, release: .3 },
  electric: { waveform: 'triangle', cutoff: 4800, attack: .01, decay: .45, sustain: .28, release: .55 },
  keyboard: { waveform: 'square', cutoff: 5600, attack: .01, decay: .3, sustain: .55, release: .35 },
  strings: { waveform: 'sawtooth', cutoff: 3600, attack: .35, decay: .8, sustain: .72, release: 1.2 },
  lead: { waveform: 'sawtooth', cutoff: 5200, attack: .02, decay: .18, sustain: .7, release: .35 },
  atmosphere: { waveform: 'sine', cutoff: 2600, attack: .8, decay: 1.4, sustain: .8, release: 2.2 },
  bass: { waveform: 'square', cutoff: 1800, attack: .01, decay: .3, sustain: .5, release: .25 }
};
const kitPresets = {
  '808': ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','High Tom','Mid Tom','Floor Tom','Crash Cymbal','Ride Cymbal','Rimshot','Clap','Bar Chimes','Kick','Snare','Closed Hi-Hat','Open Hi-Hat'],
  boombap: ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','Rimshot','Clap','High Tom','Crash Cymbal','Ride Cymbal','Snare','Clap','Bar Chimes','Kick','Snare','Closed Hi-Hat','Open Hi-Hat'],
  bedroom: ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','Floor Tom','Mid Tom','High Tom','Crash Cymbal','Ride Cymbal','Clap','Rimshot','Bar Chimes','Kick','Snare','Closed Hi-Hat','Open Hi-Hat'],
  lofi: ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','Rimshot','Clap','Floor Tom','Ride Cymbal','Crash Cymbal','Snare','Closed Hi-Hat','Bar Chimes','Kick','Snare','Open Hi-Hat','Closed Hi-Hat'],
  electronic: defaultSounds,
  acoustic: ['Kick','Snare','Closed Hi-Hat','Open Hi-Hat','High Tom','Mid Tom','Floor Tom','Crash Cymbal','Ride Cymbal','Rimshot','Clap','Bar Chimes','Kick','Snare','Closed Hi-Hat','Open Hi-Hat'],
  percussion: ['Floor Tom','Clap','Closed Hi-Hat','Open Hi-Hat','Rimshot','High Tom','Mid Tom','Bar Chimes','Ride Cymbal','Crash Cymbal','Clap','Snare','Floor Tom','High Tom','Closed Hi-Hat','Open Hi-Hat']
};
const state = {
  splitMode: 'channel', synthChannel: 0, synthInstrument: 'lead', drumKit: 'electronic', bank: 'A', waveform: 'sawtooth', octave: 0, cutoff: 4500, resonance: 1.2,
  attack: .02, decay: .18, sustain: .62, release: .35, synthVolume: .7, webAudioFontProgram: 0, engine1Effects: defaultEngine1Effects(),
  bpm: 120, selectedTrack: 0,
  tracks: [
    { name: 'Grand Piano', instrument: 'piano', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
    { name: 'Bass', instrument: 'bass', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
    { name: 'Drums', instrument: 'drums', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
    { name: 'Atmosphere Pad', instrument: 'atmosphere', volume: .7, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() }
  ],
  pads: defaultSounds.map((sound, i) => ({ note: 36 + i, sound, volume: .8, color: padColors[i], customName: '', sampleId: '' }))
};
let audioCtx, drumBus, synthFilter, midiAccess, selectedInput;
let engine1Input, engine1Output, engine1Low, engine1Mid, engine1High, engine1Reverb, engine1ReverbWet;
let engine1SpaceLeft, engine1SpaceRight, engine1SpacePanLeft, engine1SpacePanRight, engine1SpaceWet;
let engine1Delay, engine1DelayWet, engine1DelayFeedback, engine1Route;
let webAudioFontPlayer, webAudioFontPlayerPromise;
const webAudioFontPresets = new Map(), webAudioFontLoads = new Map();
const WEB_AUDIO_FONT_PLAYER_URL = 'https://surikov.github.io/webaudiofont/npm/dist/WebAudioFontPlayer.js';
const WEB_AUDIO_FONT_DATA_URL = 'https://surikov.github.io/webaudiofontdata/sound/';
const voices = new Map(), activePads = new Map(), buffers = new Map(), longPadVoices = new Map();
const loadingSamples = new Map();
const trackChains = new Map();
let learnPad = null, loopTimer = null, loopStart = 0, lastLoopPosition = -1;
let pitchBend = 0, modValue = 0;

function openSampleDatabase() {
  if (!sampleDatabase) {
    sampleDatabase = new Promise((resolve, reject) => {
      const request = indexedDB.open(SAMPLE_DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('samples', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Sample storage could not be opened.'));
    });
  }
  return sampleDatabase;
}
async function storeSample(id, blob, name) {
  const database = await openSampleDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction('samples', 'readwrite');
    transaction.objectStore('samples').put({ id, blob, name });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('WAV file could not be stored.'));
    transaction.onabort = () => reject(transaction.error || new Error('WAV file storage was cancelled.'));
  });
}
async function getStoredSample(id, name = '') {
  let storageError;
  try {
    const database = await openSampleDatabase();
    const stored = await new Promise((resolve, reject) => {
      const request = database.transaction('samples', 'readonly').objectStore('samples').get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Saved WAV file could not be read.'));
    });
    if (stored) return stored;
  } catch (error) {
    storageError = error;
    console.warn('Browser WAV storage is unavailable; trying the project audio folder:', error);
  }
  if (!name) return null;
  let response;
  try {
    response = await fetch(`Acoustic%20Drum%20Kit/${encodeURIComponent(name)}`);
  } catch (error) {
    throw new Error(`Could not restore "${name}" from browser storage or the project folder. Open the workstation through a local web server to load files from Acoustic Drum Kit.`);
  }
  if (!response.ok) {
    const reason = storageError ? 'Browser WAV storage failed and the project-folder copy is unavailable' : 'The saved WAV is missing from browser storage and the project folder';
    throw new Error(`${reason}: "${name}".`);
  }
  const blob = await response.blob();
  try {
    await storeSample(id, blob, name);
  } catch (error) {
    console.warn('WAV file played from the project folder but could not be cached:', error);
  }
  return { id, blob, name };
}
async function loadPadSample(pad) {
  const sampleId = pad.sampleId;
  if (!sampleId) return null;
  if (buffers.has(sampleId)) return buffers.get(sampleId);
  if (!loadingSamples.has(sampleId)) {
    loadingSamples.set(sampleId, (async () => {
      const stored = await getStoredSample(sampleId, pad.customName);
      if (!stored) throw new Error(`Saved WAV file "${pad.customName || sampleId}" is missing.`);
      initAudio();
      const decoded = await audioCtx.decodeAudioData(await stored.blob.arrayBuffer());
      buffers.set(sampleId, decoded);
      return decoded;
    })());
  }
  try {
    return await loadingSamples.get(sampleId);
  } finally {
    loadingSamples.delete(sampleId);
  }
}
function base64ToBlob(data, type) {
  const binary = atob(data), bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function defaultTrackEffects() {
  return {
    eq: { enabled: true, low: 0, mid: 0, high: 0 },
    compressor: { enabled: true, threshold: -18, ratio: 4 },
    reverb: { enabled: true, mix: .18, decay: 2 },
    chorus: { enabled: false, mix: .3, rate: 1.5 },
    delay: { enabled: false, mix: .25, time: .35 },
    distortion: { enabled: false, drive: 25 }
  };
}

function defaultEngine1Effects() {
  return {
    eq: { enabled: true, low: 0, mid: 0, high: 0 },
    reverb: { enabled: false, mix: .2, decay: 2 },
    spacemaker: { enabled: false, mix: .2, space: .18 },
    delay: { enabled: false, mix: .2, time: .35, feedback: .25 }
  };
}

function normalizeEngine1Effects() {
  const saved = state.engine1Effects || {};
  state.engine1Effects = defaultEngine1Effects();
  Object.keys(state.engine1Effects).forEach((effect) => {
    state.engine1Effects[effect] = Object.assign(state.engine1Effects[effect], saved[effect] || {});
  });
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) Object.assign(state, saved);
    if (!Number.isInteger(state.synthChannel)) state.synthChannel = 0;
    if (state.synthInstrument === 'soundfont') {
      state.synthInstrument = 'webaudiofont';
      state.webAudioFontProgram = saved && Number.isInteger(saved.soundfontProgram) ? saved.soundfontProgram : 0;
    }
    delete state.soundfontProgram;
    if (!instrumentPresets[state.synthInstrument] && state.synthInstrument !== 'webaudiofont') state.synthInstrument = 'lead';
    if (!Number.isInteger(state.webAudioFontProgram) || state.webAudioFontProgram < 0 || state.webAudioFontProgram > 127) state.webAudioFontProgram = 0;
    normalizeEngine1Effects();
    if (!kitPresets[state.drumKit]) state.drumKit = '808';
    if (!Array.isArray(state.tracks) || state.tracks.length < 1) {
      state.tracks = [
        { name: 'Grand Piano', instrument: 'piano', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
        { name: 'Bass', instrument: 'bass', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
        { name: 'Drums', instrument: 'drums', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() },
        { name: 'Atmosphere Pad', instrument: 'atmosphere', volume: .7, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() }
      ];
    }
    state.tracks.forEach((track) => {
      track.effects = Object.assign(defaultTrackEffects(), track.effects || {});
      track.events = Array.isArray(track.events) ? track.events : [];
    });
  } catch (error) { console.warn('Preset could not be loaded:', error); }
}
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({...state, pads: state.pads.map(({customName, ...pad}) => ({...pad, customName}))}));
}
function getSavedSessions() {
  const saved = JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]');
  if (!Array.isArray(saved)) throw new Error('Saved sessions data is not a list.');
  return saved;
}
function refreshSavedSessions(selectedId = '') {
  const select = $('savedSessions');
  let sessions;
  try {
    sessions = getSavedSessions();
  } catch (error) {
    console.error('Saved sessions could not be read:', error);
    alert(`Saved sessions could not be read: ${error.message}`);
    select.innerHTML = '';
    select.add(new Option('Saved sessions unavailable', ''));
    $('loadSession').disabled = true;
    $('deleteSession').disabled = true;
    return;
  }
  select.innerHTML = '';
  if (!sessions.length) {
    select.add(new Option('No saved sessions', ''));
    $('loadSession').disabled = true;
    $('deleteSession').disabled = true;
    return;
  }
  sessions.forEach((session) => select.add(new Option(session.name, session.id)));
  if (selectedId && sessions.some((session) => session.id === selectedId)) select.value = selectedId;
  $('loadSession').disabled = !select.value;
  $('deleteSession').disabled = !select.value;
}
function saveNamedSession() {
  const name = $('sessionName').value.trim();
  if (!name) {
    alert('Enter a name for this session or preset.');
    $('sessionName').focus();
    return;
  }
  try {
    const sessions = getSavedSessions();
    const existing = sessions.find((session) => session.name.toLowerCase() === name.toLowerCase());
    const id = existing ? existing.id : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const snapshot = JSON.parse(JSON.stringify(state));
    if (existing) {
      existing.name = name;
      existing.state = snapshot;
    } else {
      sessions.push({ id, name, state: snapshot });
    }
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    $('sessionName').value = name;
    refreshSavedSessions(id);
  } catch (error) {
    console.error('Session could not be saved:', error);
    alert(`Session could not be saved: ${error.message}`);
  }
}
function loadNamedSession() {
  try {
    const session = getSavedSessions().find((item) => item.id === $('savedSessions').value);
    if (!session) return;
    if (loopTimer) stopLoop();
    Object.assign(state, session.state);
    applyState();
    saveState();
    $('sessionName').value = session.name;
  } catch (error) {
    console.error('Session could not be loaded:', error);
    alert(`Session could not be loaded: ${error.message}`);
  }
}
function deleteNamedSession() {
  const select = $('savedSessions');
  const sessionId = select.value;
  if (!sessionId) return;
  try {
    const sessions = getSavedSessions();
    const session = sessions.find((item) => item.id === sessionId);
    if (!session || !confirm(`Delete saved session "${session.name}"?`)) return;
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.filter((item) => item.id !== sessionId)));
    refreshSavedSessions();
    $('sessionName').value = '';
  } catch (error) {
    console.error('Session could not be deleted:', error);
    alert(`Session could not be deleted: ${error.message}`);
  }
}
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    drumBus = audioCtx.createGain();
    synthFilter = audioCtx.createBiquadFilter(); synthFilter.type = 'lowpass';
    drumBus.connect(audioCtx.destination);
    initTrackChains();
    initEngine1Effects();
    updateSynthControls();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  $('audioStatus').textContent = 'Audio ready';
  $('audioStatus').className = 'status-dot online';
}
function initEngine1Effects() {
  engine1Input = audioCtx.createGain();
  engine1Output = audioCtx.createGain();
  engine1Low = audioCtx.createBiquadFilter();
  engine1Mid = audioCtx.createBiquadFilter();
  engine1High = audioCtx.createBiquadFilter();
  engine1Low.type = 'lowshelf'; engine1Low.frequency.value = 250;
  engine1Mid.type = 'peaking'; engine1Mid.frequency.value = 1500; engine1Mid.Q.value = 1;
  engine1High.type = 'highshelf'; engine1High.frequency.value = 5000;
  engine1Input.connect(synthFilter);
  synthFilter.connect(engine1Low).connect(engine1Mid).connect(engine1High);
  engine1High.connect(engine1Output);

  engine1Reverb = audioCtx.createConvolver();
  engine1Reverb.buffer = createImpulse(state.engine1Effects.reverb.decay);
  engine1ReverbWet = audioCtx.createGain();
  engine1High.connect(engine1Reverb).connect(engine1ReverbWet).connect(engine1Output);

  engine1SpaceLeft = audioCtx.createDelay(1.5);
  engine1SpaceRight = audioCtx.createDelay(1.5);
  engine1SpacePanLeft = audioCtx.createStereoPanner();
  engine1SpacePanRight = audioCtx.createStereoPanner();
  engine1SpacePanLeft.pan.value = -1; engine1SpacePanRight.pan.value = 1;
  engine1SpaceWet = audioCtx.createGain();
  engine1High.connect(engine1SpaceLeft).connect(engine1SpacePanLeft).connect(engine1SpaceWet);
  engine1High.connect(engine1SpaceRight).connect(engine1SpacePanRight).connect(engine1SpaceWet);
  engine1SpaceWet.connect(engine1Output);

  engine1Delay = audioCtx.createDelay(2);
  engine1DelayWet = audioCtx.createGain();
  engine1DelayFeedback = audioCtx.createGain();
  engine1High.connect(engine1Delay);
  engine1Delay.connect(engine1DelayWet).connect(engine1Output);
  engine1Delay.connect(engine1DelayFeedback).connect(engine1Delay);
  routeEngine1ToTrack(state.selectedTrack);
  updateEngine1EffectNodes();
}
function updateEngine1EffectNodes() {
  if (!audioCtx || !engine1Low) return;
  const effects = state.engine1Effects;
  engine1Low.gain.value = effects.eq.enabled ? effects.eq.low : 0;
  engine1Mid.gain.value = effects.eq.enabled ? effects.eq.mid : 0;
  engine1High.gain.value = effects.eq.enabled ? effects.eq.high : 0;
  engine1ReverbWet.gain.value = effects.reverb.enabled ? effects.reverb.mix : 0;
  engine1SpaceLeft.delayTime.value = effects.spacemaker.space;
  engine1SpaceRight.delayTime.value = Math.min(1.4, effects.spacemaker.space * 1.27);
  engine1SpaceWet.gain.value = effects.spacemaker.enabled ? effects.spacemaker.mix : 0;
  engine1Delay.delayTime.value = effects.delay.time;
  engine1DelayWet.gain.value = effects.delay.enabled ? effects.delay.mix : 0;
  engine1DelayFeedback.gain.value = effects.delay.enabled ? effects.delay.feedback : 0;
}
function loadWebAudioFontPlayer() {
  if (webAudioFontPlayer) return Promise.resolve(webAudioFontPlayer);
  if (!webAudioFontPlayerPromise) {
    webAudioFontPlayerPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = WEB_AUDIO_FONT_PLAYER_URL;
      script.async = true;
      script.onload = () => {
        if (typeof window.WebAudioFontPlayer !== 'function') {
          reject(new Error('WebAudioFontPlayer loaded without exposing its player constructor.'));
          return;
        }
        try {
          webAudioFontPlayer = new window.WebAudioFontPlayer();
          resolve(webAudioFontPlayer);
        } catch (error) {
          reject(error);
        }
      };
      script.onerror = () => reject(new Error('WebAudioFontPlayer could not be downloaded from surikov.github.io.'));
      document.head.appendChild(script);
    }).catch((error) => {
      webAudioFontPlayerPromise = null;
      throw error;
    });
  }
  return webAudioFontPlayerPromise;
}
function loadWebAudioFontPreset(program) {
  if (webAudioFontPresets.has(program)) return Promise.resolve(webAudioFontPresets.get(program));
  if (webAudioFontLoads.has(program)) return webAudioFontLoads.get(program);
  const filename = `${String(program * 10).padStart(4, '0')}_GeneralUserGS_sf2_file.js`;
  const variableName = `_tone_${filename.slice(0, -3)}`;
  const loading = loadWebAudioFontPlayer().then((player) => new Promise((resolve, reject) => {
    const finishLoading = () => {
      try {
        const preset = window[variableName];
        if (!preset) throw new Error(`WebAudioFont instrument data was not found after loading ${filename}.`);
        player.loader.decodeAfterLoading(audioCtx, variableName);
        player.loader.waitOrFinish(variableName, () => {
          webAudioFontPresets.set(program, preset);
          resolve(preset);
        });
      } catch (error) {
        reject(error);
      }
    };
    if (window[variableName]) {
      finishLoading();
      return;
    }
    const script = document.createElement('script');
    script.src = `${WEB_AUDIO_FONT_DATA_URL}${filename}`;
    script.async = true;
    script.onload = finishLoading;
    script.onerror = () => reject(new Error(`WebAudioFont instrument data could not be downloaded: ${filename}.`));
    document.head.appendChild(script);
  }));
  webAudioFontLoads.set(program, loading);
  loading.then(() => webAudioFontLoads.delete(program), () => webAudioFontLoads.delete(program));
  return loading;
}
function routeEngine1ToTrack(index) {
  const destination = trackChains.get(index) ? trackChains.get(index).input : audioCtx.destination;
  if (engine1Route === destination) return;
  engine1Output.disconnect();
  engine1Output.connect(destination);
  engine1Route = destination;
}
function midiNoteFrequency(note) { return 440 * Math.pow(2, (note - 69) / 12); }
function initTrackChains() {
  state.tracks.forEach((track, index) => {
    if (trackChains.has(index)) return;
    const input = audioCtx.createGain();
    const low = audioCtx.createBiquadFilter(), mid = audioCtx.createBiquadFilter(), high = audioCtx.createBiquadFilter();
    low.type = 'lowshelf'; low.frequency.value = 250;
    mid.type = 'peaking'; mid.frequency.value = 1500; mid.Q.value = 1;
    high.type = 'highshelf'; high.frequency.value = 5000;
    const compressor = audioCtx.createDynamicsCompressor();
    const distortion = audioCtx.createWaveShaper();
    const delay = audioCtx.createDelay(2), delayWet = audioCtx.createGain();
    const chorusDelay = audioCtx.createDelay(0.05), chorusWet = audioCtx.createGain();
    const chorusLfo = audioCtx.createOscillator(), chorusDepth = audioCtx.createGain();
    chorusLfo.frequency.value = 1.5; chorusDepth.gain.value = .003;
    chorusLfo.connect(chorusDepth).connect(chorusDelay.delayTime);
    const reverb = audioCtx.createConvolver(), reverbWet = audioCtx.createGain(), reverbDry = audioCtx.createGain();
    reverb.buffer = createImpulse(track.effects.reverb.decay);
    const volume = audioCtx.createGain(); volume.gain.value = track.volume;

    input.connect(low).connect(mid).connect(high).connect(distortion).connect(compressor).connect(volume);
    volume.connect(delay).connect(delayWet).connect(audioCtx.destination);
    volume.connect(chorusDelay).connect(chorusWet).connect(audioCtx.destination);
    volume.connect(reverbDry).connect(audioCtx.destination);
    volume.connect(reverb).connect(reverbWet).connect(audioCtx.destination);
    volume.connect(audioCtx.destination);
    chorusLfo.start();
    trackChains.set(index, { input, low, mid, high, compressor, distortion, delay, delayWet, chorusDelay, chorusWet, chorusLfo, chorusDepth, reverb, reverbWet, reverbDry, volume });
  });
  updateTrackEffectNodes();
}
function createImpulse(duration) {
  const length = Math.floor(audioCtx.sampleRate * duration), impulse = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  return impulse;
}
function makeDistortionCurve(amount) {
  const k = amount * 2, samples = 44100, curve = new Float32Array(samples);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = i * 2 / samples - 1;
    curve[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x));
  }
  return curve;
}
function updateTrackEffectNodes() {
  if (!audioCtx) return;
  state.tracks.forEach((track, index) => {
    const chain = trackChains.get(index); if (!chain) return;
    const effects = track.effects;
    chain.low.gain.value = effects.eq.low; chain.mid.gain.value = effects.eq.mid; chain.high.gain.value = effects.eq.high;
    chain.compressor.threshold.value = effects.compressor.threshold; chain.compressor.ratio.value = effects.compressor.ratio;
    chain.distortion.curve = makeDistortionCurve(effects.distortion.enabled ? effects.distortion.drive : 0);
    chain.delay.delayTime.value = effects.delay.time;
    chain.delayWet.gain.value = effects.delay.enabled ? effects.delay.mix : 0;
    chain.chorusWet.gain.value = effects.chorus.enabled ? effects.chorus.mix : 0;
    chain.chorusLfo.frequency.value = effects.chorus.rate;
    chain.reverbWet.gain.value = effects.reverb.enabled ? effects.reverb.mix : 0;
    chain.reverbDry.gain.value = effects.reverb.enabled ? 1 - effects.reverb.mix * .35 : 1;
    chain.volume.gain.value = track.mute ? 0 : track.volume;
  });
}
function getTrackOutput(index = state.selectedTrack) {
  if (!audioCtx) initAudio();
  const chain = trackChains.get(index);
  return chain ? chain.input : audioCtx.destination;
}
function getDrumTrackIndex() {
  const index = state.tracks.findIndex((track) => track.instrument === 'drums');
  return index >= 0 ? index : state.selectedTrack;
}
function startVoice(note, velocity = 100, trackIndex = state.selectedTrack) {
  initAudio(); if (voices.has(note)) stopVoice(note);
  if (state.synthInstrument === 'webaudiofont') {
    const voice = { webaudiofont: true, midiNote: note + state.octave * 12, trackIndex };
    const program = state.webAudioFontProgram;
    voices.set(note, voice);
    updateVoiceCount();
    highlightKey(note, true);
    if (state.synthVolume === 0) {
      voice.muted = true;
      return;
    }
    $('audioStatus').textContent = 'Loading WebAudioFont instrument...';
    $('audioStatus').className = 'status-dot';
    loadWebAudioFontPreset(program).then((preset) => {
      if (voices.get(note) !== voice) return;
      const volume = velocity / 127 * state.synthVolume;
      if (volume <= 0) {
        voice.muted = true;
        return;
      }
      routeEngine1ToTrack(voice.trackIndex);
      voice.envelope = webAudioFontPlayer.queueWaveTable(
        audioCtx,
        engine1Input,
        preset,
        audioCtx.currentTime,
        voice.midiNote,
        3600,
        volume
      );
      if (!voice.envelope) throw new Error(`WebAudioFont program ${program + 1} has no sample for MIDI note ${voice.midiNote}.`);
      $('audioStatus').textContent = 'WebAudioFont ready';
      $('audioStatus').className = 'status-dot online';
    }).catch((error) => {
      if (voices.get(note) === voice) {
        voices.delete(note);
        updateVoiceCount();
        highlightKey(note, false);
      }
      $('audioStatus').textContent = 'Instrument load failed';
      $('audioStatus').className = 'status-dot offline';
      console.error('WebAudioFont instrument could not be loaded:', error);
      alert(`WebAudioFont instrument could not be loaded: ${error.message}`);
    });
    return;
  }
  const now = audioCtx.currentTime, gain = audioCtx.createGain(), osc = audioCtx.createOscillator();
  osc.type = state.waveform; osc.frequency.setValueAtTime(midiNoteFrequency(note + state.octave * 12), now);
  osc.detune.setValueAtTime(pitchBend * 100, now); osc.connect(gain).connect(engine1Input); routeEngine1ToTrack(trackIndex);
  const peak = Math.max(.001, velocity / 127 * state.synthVolume);
  gain.gain.setValueAtTime(.0001, now); gain.gain.linearRampToValueAtTime(peak, now + state.attack);
  gain.gain.linearRampToValueAtTime(peak * state.sustain, now + state.attack + state.decay);
  osc.start(now); voices.set(note, { osc, gain }); updateVoiceCount(); highlightKey(note, true);
}
function stopVoice(note) {
  const voice = voices.get(note); if (!voice || !audioCtx) return;
  if (voice.webaudiofont) {
    if (voice.envelope) voice.envelope.cancel();
    voices.delete(note);
    updateVoiceCount();
    highlightKey(note, false);
    return;
  }
  const now = audioCtx.currentTime; voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setTargetAtTime(.0001, now, Math.max(.01, state.release / 4));
  voice.osc.stop(now + state.release); voices.delete(note); updateVoiceCount(); highlightKey(note, false);
}
function updateVoiceCount() { $('voiceCount').textContent = `${voices.size} voice${voices.size === 1 ? '' : 's'}`; }
function updateSynthControls() {
  if (!synthFilter) return;
  synthFilter.frequency.setTargetAtTime(Math.min(18000, state.cutoff + modValue * 70), audioCtx.currentTime, .01);
  synthFilter.Q.value = state.resonance;
}

function noiseBuffer() {
  const length = audioCtx.sampleRate * 2, buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
function tone(time, frequency, duration, gainValue, type = 'sine', destination = null) {
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(); osc.type = type; osc.frequency.setValueAtTime(frequency, time);
  gain.gain.setValueAtTime(gainValue, time); gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  osc.connect(gain).connect(destination || getTrackOutput(state.tracks.findIndex((track) => track.instrument === 'drums'))); osc.start(time); osc.stop(time + duration);
}
function noise(time, duration, gainValue, highpass = 500) {
  const source = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), gain = audioCtx.createGain();
  source.buffer = noiseBuffer(); filter.type = 'highpass'; filter.frequency.value = highpass;
  gain.gain.setValueAtTime(gainValue, time); gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  source.connect(filter).connect(gain).connect(getTrackOutput(state.tracks.findIndex((track) => track.instrument === 'drums'))); source.start(time); source.stop(time + duration);
}
function playProcedural(sound, velocity) {
  initAudio(); const now = audioCtx.currentTime, level = velocity / 127;
  if (sound === 'Kick') { tone(now, 155, .08, .9 * level, 'sine'); const osc = audioCtx.createOscillator(); const g = audioCtx.createGain(); osc.frequency.setValueAtTime(145, now); osc.frequency.exponentialRampToValueAtTime(48, now + .45); g.gain.setValueAtTime(.9 * level, now); g.gain.exponentialRampToValueAtTime(.0001, now + .45); osc.connect(g).connect(getTrackOutput(getDrumTrackIndex())); osc.start(now); osc.stop(now + .46); }
  else if (sound === 'Snare') { tone(now, 190, .12, .25 * level, 'triangle'); noise(now, .2, .55 * level, 1300); }
  else if (sound === 'Closed Hi-Hat') { noise(now, .09, .32 * level, 5000); [1, 1.48, 1.81].forEach((r) => tone(now, 3300 * r, .06, .08 * level, 'square')); }
  else if (sound === 'Open Hi-Hat') { noise(now, .55, .28 * level, 4500); [1, 1.48, 1.81].forEach((r) => tone(now, 3300 * r, .48, .05 * level, 'square')); }
  else if (sound.includes('Tom')) { const freq = sound === 'High Tom' ? 210 : sound === 'Mid Tom' ? 145 : 95; tone(now, freq, .5, .65 * level, 'sine'); tone(now, freq * 1.47, .12, .12 * level, 'triangle'); }
  else if (sound === 'Crash Cymbal' || sound === 'Ride Cymbal') { noise(now, sound === 'Crash Cymbal' ? 1.5 : 1, .34 * level, 2600); [1, 1.33, 1.61, 2.03].forEach((r) => tone(now, 480 * r, sound === 'Crash Cymbal' ? 1.2 : .8, .06 * level, 'square')); }
  else if (sound === 'Rimshot') { tone(now, 950, .08, .4 * level, 'square'); noise(now, .035, .3 * level, 2500); }
  else if (sound === 'Clap') { [0, .012, .025, .04].forEach((offset) => noise(now + offset, .11, .2 * level, 900)); }
  else if (sound === 'Bar Chimes') { for (let i = 0; i < 13; i++) tone(now + i * .035, 1800 + i * 310, 1.7 - i * .04, .055 * level, 'sine'); }
}
function chokeOpenHat() {
  const voice = activePads.get('openHat'); if (!voice || !audioCtx) return;
  const now = audioCtx.currentTime; voice.gain.cancelScheduledValues(now); voice.gain.setTargetAtTime(.0001, now, .012); activePads.delete('openHat');
}
async function playPad(index, velocity = 110) {
  initAudio(); const pad = state.pads[index]; if (!pad) return;
  recordLiveEvent({ type: 'pad', pad: index, velocity });
  const activeLongVoice = longPadVoices.get(index);
  if (activeLongVoice) {
    const now = audioCtx.currentTime;
    activeLongVoice.gain.gain.cancelScheduledValues(now);
    activeLongVoice.gain.gain.setTargetAtTime(.0001, now, .012);
    activeLongVoice.source.stop(now + .06);
    longPadVoices.delete(index);
    return;
  }
  if (pad.sound === 'Closed Hi-Hat') chokeOpenHat();
  if (pad.sound === 'Open Hi-Hat') {
    const now = audioCtx.currentTime, level = pad.volume * velocity / 127;
    const source = audioCtx.createBufferSource(), gain = audioCtx.createGain();
    source.buffer = noiseBuffer(); gain.gain.setValueAtTime(level * .28, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .55);
    source.connect(gain).connect(getTrackOutput(getDrumTrackIndex())); source.start(now); source.stop(now + .56);
    [1, 1.48, 1.81].forEach((ratio) => tone(now, 3300 * ratio, .48, .05 * level, 'square'));
    activePads.set('openHat', { gain });
  } else if (pad.sound === 'Custom WAV') {
    let buffer;
    try {
      buffer = await loadPadSample(pad);
    } catch (error) {
      console.error('Saved WAV file could not be loaded:', error);
      alert(`Saved WAV file could not be loaded: ${error.message}`);
      return;
    }
    if (!buffer) return;
    const source = audioCtx.createBufferSource(), g = audioCtx.createGain();
    source.buffer = buffer; g.gain.value = pad.volume * velocity / 127; source.connect(g).connect(getTrackOutput(getDrumTrackIndex()));
    if (buffer.duration > 5) {
      longPadVoices.set(index, { source, gain: g });
      source.addEventListener('ended', () => {
        const currentVoice = longPadVoices.get(index);
        if (currentVoice && currentVoice.source === source) longPadVoices.delete(index);
      });
    }
    source.start(audioCtx.currentTime);
  } else playProcedural(pad.sound, velocity * pad.volume);
  const el = document.querySelector(`[data-pad="${index}"]`); if (el) { el.classList.add('hit'); requestAnimationFrame(() => el.classList.remove('hit')); }
}

function routeMidi(data) {
  const status = data[0], type = status & 0xf0, channel = status & 0x0f, note = data[1], velocity = data[2] || 0;
  if (type === 0xe0) {
    pitchBend = ((data[2] << 7) + data[1] - 8192) / 8192 * 2;
    voices.forEach((voice) => { if (voice.osc) voice.osc.detune.setTargetAtTime(pitchBend * 100, audioCtx.currentTime, .01); });
    return;
  }
  if (type === 0xb0 && data[1] === 1) {
    modValue = data[2];
    updateSynthControls();
    return;
  }
  if (type !== 0x90 && type !== 0x80) return;
  const isOn = type === 0x90 && velocity > 0;
  $('monitorBadge').textContent = `CH ${channel + 1} · Note ${note} · Vel ${velocity}`;
  if (learnPad !== null && isOn) {
    state.pads[learnPad].note = note;
    learnPad = null;
    saveState();
    renderPads();
    return;
  }
  const drums = state.splitMode === 'channel' ? channel === 9 : note >= 36 && note <= 51;
  if (drums) { const index = state.pads.findIndex((pad) => pad.note === note); if (isOn && index >= 0) playPad(index, velocity); }
  else if (state.synthChannel === -1 || channel === state.synthChannel || state.splitMode === 'note') { if (isOn) { startVoice(note, velocity); recordLiveEvent({ type: 'noteOn', note, velocity }); } else { stopVoice(note); recordLiveEvent({ type: 'noteOff', note, velocity: 0 }); } }
}
function bindMidi(input) { if (selectedInput) selectedInput.onmidimessage = null; selectedInput = input; if (input) { input.onmidimessage = (event) => routeMidi([...event.data]); $('midiStatus').textContent = `${input.name || 'MIDI'} connected`; $('midiStatus').className = 'status-dot online'; } }
async function connectMidi() {
  initAudio();
  if (!navigator.requestMIDIAccess) { $('midiStatus').textContent = 'Web MIDI unavailable'; return; }
  try { midiAccess = await navigator.requestMIDIAccess(); refreshInputs(); midiAccess.onstatechange = refreshInputs; } catch (error) { $('midiStatus').textContent = 'MIDI permission denied'; console.error(error); }
}
function refreshInputs() {
  const select = $('midiInput'), current = select.value; select.innerHTML = '<option value="test">Computer Keyboard + Mouse Test Mode</option>';
  midiAccess.inputs.forEach((input) => { const option = new Option(`${input.name} (${input.manufacturer || 'MIDI'})`, input.id); select.add(option); });
  const selectedId = current !== 'test' && midiAccess.inputs.has(current) ? current : midiAccess.inputs.keys().next().value;
  select.value = selectedId || 'test';
  bindMidi(select.value === 'test' ? null : midiAccess.inputs.get(select.value));
}

function createKeyboard() {
  const keyboard = $('keyboard'), whiteNotes = new Set([0, 2, 4, 5, 7, 9, 11]);
  let whiteIndex = 0;
  for (let note = 60; note <= 84; note++) {
    const key = document.createElement('button');
    const isWhite = whiteNotes.has(note % 12);
    key.className = `key ${isWhite ? 'white' : 'black'}`;
    key.dataset.note = note;
    if (isWhite) {
      key.style.left = `${whiteIndex * 100 / 15}%`;
      key.style.width = `${100 / 15}%`;
      key.innerHTML = `<span class="key-label">${['C','D','E','F','G','A','B'][[0,2,4,5,7,9,11].indexOf(note % 12)]}</span>`;
      whiteIndex++;
    } else {
      key.style.left = `${(whiteIndex - .3) * 100 / 15}%`;
      key.style.width = `${.6 * 100 / 15}%`;
    }
    key.addEventListener('pointerdown', () => { initAudio(); startVoice(note, 110); recordLiveEvent({ type: 'noteOn', note, velocity: 110 }); });
    key.addEventListener('pointerup', () => { stopVoice(note); recordLiveEvent({ type: 'noteOff', note, velocity: 0 }); });
    keyboard.appendChild(key);
  }
}
function highlightKey(note, active) { const key = document.querySelector(`.key[data-note="${note}"]`); if (key) key.classList.toggle('active', active); }
function renderPads() {
  const grid = $('padGrid'); grid.innerHTML = '';
  const start = state.bank === 'A' ? 0 : 8;
  for (let i = start; i < start + 8; i++) {
    const pad = state.pads[i], el = document.createElement('article'); el.className = 'pad'; el.dataset.pad = i; el.style.setProperty('--pad-color', pad.color); el.style.setProperty('--pad-bg', `${pad.color}18`);
    const options = soundOptions.map((sound) => `<option ${sound === pad.sound ? 'selected' : ''}>${sound}</option>`).join('');
    el.innerHTML = `<div class="pad-number">PAD ${i + 1} · NOTE ${pad.note}</div><div class="pad-name">${pad.sound}</div><select class="sound">${options}</select><input class="pad-volume" type="range" min="0" max="1" step=".01" value="${pad.volume}" title="Pad volume"><div class="pad-actions"><button class="learn">Learn</button><button class="load">Load audio</button><input class="file" type="file" accept="audio/wav,audio/mpeg" hidden></div><div class="pad-file">${pad.customName || 'Procedural sound'}</div>`;
    el.addEventListener('pointerdown', (event) => { if (!event.target.closest('button,select,input')) playPad(i, 110); });
    el.querySelector('.sound').addEventListener('change', (event) => { pad.sound = event.target.value; saveState(); renderPads(); });
    el.querySelector('.pad-volume').addEventListener('input', (event) => { pad.volume = Number(event.target.value); saveState(); });
    el.querySelector('.learn').addEventListener('click', () => { document.querySelectorAll('.learn').forEach((button) => button.classList.remove('active')); el.querySelector('.learn').classList.add('active'); learnPad = i; });
    const file = el.querySelector('.file'); el.querySelector('.load').addEventListener('click', () => file.click()); file.addEventListener('change', async () => {
      const blob = file.files[0];
      if (!blob) return;
      try {
        initAudio();
        const decoded = await audioCtx.decodeAudioData(await blob.arrayBuffer());
        const sampleId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        await storeSample(sampleId, blob, blob.name);
        buffers.set(sampleId, decoded);
        pad.sound = 'Custom WAV';
        pad.customName = blob.name;
        pad.sampleId = sampleId;
        saveState();
        renderPads();
      } catch (error) {
        console.error('WAV file could not be loaded:', error);
        alert(`WAV file could not be loaded or saved: ${error.message}`);
      }
    });
    grid.appendChild(el);
  }
}
function wireControls() {
  const webAudioFontSelect = $('webAudioFontProgram');
  midiInstrumentNames.forEach((name, program) => webAudioFontSelect.add(new Option(`${program + 1}. ${name}`, String(program))));
  $('bpm').addEventListener('change', (event) => { state.bpm = Math.max(40, Math.min(240, Number(event.target.value) || 120)); event.target.value = state.bpm; saveState(); });
  $('addTrack').addEventListener('click', addTrack);
  $('startLoop').addEventListener('click', startLoop);
  $('stopLoop').addEventListener('click', stopLoop);
  $('recordLoop').addEventListener('click', () => {
    const track = state.tracks[state.selectedTrack];
    track.recording = !track.recording;
    state.tracks.forEach((item, index) => { if (index !== state.selectedTrack) item.recording = false; });
    $('recordLoop').classList.toggle('armed', track.recording);
    saveState();
    renderTracks();
  });
  document.querySelectorAll('.effect-toggle').forEach((button) => button.addEventListener('click', () => {
    const track = state.tracks[state.selectedTrack], effect = button.dataset.effect;
    track.effects[effect].enabled = !track.effects[effect].enabled;
    if (effect === 'reverb' && track.effects[effect].enabled && audioCtx) {
      const chain = trackChains.get(state.selectedTrack);
      if (chain) chain.reverb.buffer = createImpulse(track.effects.reverb.decay);
    }
    saveState();
    updateTrackEffectNodes();
    renderEffectsTrack();
  }));
  document.querySelectorAll('.effect-control').forEach((control) => control.addEventListener('input', () => {
    const track = state.tracks[state.selectedTrack], effect = control.dataset.effect;
    track.effects[effect][control.dataset.param] = Number(control.value);
    if (effect === 'reverb' && audioCtx) {
      const chain = trackChains.get(state.selectedTrack);
      if (chain) chain.reverb.buffer = createImpulse(track.effects.reverb.decay);
    }
    saveState();
    updateTrackEffectNodes();
  }));
  document.querySelectorAll('.engine1-effect-toggle').forEach((button) => button.addEventListener('click', () => {
    const effect = button.dataset.engine1Effect;
    state.engine1Effects[effect].enabled = !state.engine1Effects[effect].enabled;
    saveState();
    renderEngine1Effects();
  }));
  document.querySelectorAll('.engine1-effect-control').forEach((control) => control.addEventListener('input', () => {
    const effect = control.dataset.effect, parameter = control.dataset.param;
    state.engine1Effects[effect][parameter] = Number(control.value);
    if (effect === 'reverb' && parameter === 'decay' && engine1Reverb) {
      engine1Reverb.buffer = createImpulse(state.engine1Effects.reverb.decay);
    }
    saveState();
    updateEngine1EffectNodes();
  }));
  $('connectMidi').addEventListener('click', connectMidi); $('midiInput').addEventListener('change', (event) => bindMidi(event.target.value === 'test' ? null : midiAccess.inputs.get(event.target.value)));
  $('splitMode').addEventListener('change', (event) => { state.splitMode = event.target.value; saveState(); });
  $('synthChannel').addEventListener('change', (event) => { state.synthChannel = Number(event.target.value); saveState(); });
  $('synthInstrument').addEventListener('change', (event) => {
    state.synthInstrument = event.target.value;
    if (state.synthInstrument !== 'webaudiofont') Object.assign(state, instrumentPresets[state.synthInstrument]);
    applyState();
    saveState();
  });
  webAudioFontSelect.addEventListener('change', (event) => {
    state.webAudioFontProgram = Number(event.target.value);
    saveState();
  });
  $('drumKit').addEventListener('change', (event) => { state.drumKit = event.target.value; kitPresets[state.drumKit].forEach((sound, i) => { state.pads[i].sound = sound; state.pads[i].customName = ''; state.pads[i].sampleId = ''; }); saveState(); renderPads(); });
  [['waveform','waveform'],['octave','octave'],['cutoff','cutoff'],['resonance','resonance'],['attack','attack'],['decay','decay'],['sustain','sustain'],['release','release'],['synthVolume','synthVolume']].forEach(([id, key]) => $(id).addEventListener('input', (event) => { state[key] = id === 'waveform' ? event.target.value : Number(event.target.value); updateOutputs(); updateSynthControls(); saveState(); }));
  document.querySelectorAll('.bank-tab').forEach((button) => button.addEventListener('click', () => { state.bank = button.dataset.bank; document.querySelectorAll('.bank-tab').forEach((b) => b.classList.toggle('active', b === button)); renderPads(); }));
  $('exportPreset').addEventListener('click', async () => {
    try {
      const sampleNames = new Map(state.pads.filter((pad) => pad.sampleId).map((pad) => [pad.sampleId, pad.customName]));
      const samples = await Promise.all([...sampleNames].map(async ([id, name]) => {
        const sample = await getStoredSample(id, name);
        if (!sample) throw new Error(`Saved WAV file "${id}" is missing.`);
        return { id, name: sample.name, type: sample.blob.type, data: await blobToBase64(sample.blob) };
      }));
      const blob = new Blob([JSON.stringify({ version: 1, state, samples }, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'smk25ii-preset.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('Preset could not be exported:', error);
      alert(`Preset could not be exported: ${error.message}`);
    }
  });
  $('saveSession').addEventListener('click', saveNamedSession);
  $('loadSession').addEventListener('click', loadNamedSession);
  $('deleteSession').addEventListener('click', deleteNamedSession);
  $('savedSessions').addEventListener('change', (event) => {
    try {
      const session = getSavedSessions().find((item) => item.id === event.target.value);
      $('loadSession').disabled = !session;
      $('deleteSession').disabled = !session;
      if (session) $('sessionName').value = session.name;
    } catch (error) {
      console.error('Saved sessions could not be read:', error);
      alert(`Saved sessions could not be read: ${error.message}`);
      refreshSavedSessions();
    }
  });
  $('minimizeTracks').addEventListener('click', () => {
    const panel = document.querySelector('.tracks-panel');
    const minimized = panel.classList.toggle('minimized');
    $('minimizeTracks').textContent = minimized ? 'Expand' : 'Minimize';
    $('minimizeTracks').setAttribute('aria-expanded', String(!minimized));
  });
  $('closeTracks').addEventListener('click', () => {
    document.querySelector('.tracks-panel').classList.add('hidden');
    $('showTracks').classList.remove('hidden');
  });
  $('showTracks').addEventListener('click', () => {
    document.querySelector('.tracks-panel').classList.remove('hidden');
    $('showTracks').classList.add('hidden');
  });
  $('importPreset').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      const presetState = imported.state || imported;
      for (const sample of imported.samples || []) await storeSample(sample.id, base64ToBlob(sample.data, sample.type || 'audio/wav'), sample.name);
      Object.assign(state, presetState);
      saveState();
      applyState();
    } catch (error) {
      console.error('Preset could not be imported:', error);
      alert(`Preset could not be imported: ${error.message}`);
    } finally {
      event.target.value = '';
    }
  });
  $('resetPreset').addEventListener('click', () => { localStorage.removeItem(STORAGE_KEY); location.reload(); });
}
function updateOutputs() { [['octaveValue', state.octave],['cutoffValue', `${state.cutoff} Hz`],['resonanceValue', state.resonance],['attackValue', `${state.attack} s`],['decayValue', `${state.decay} s`],['sustainValue', state.sustain],['releaseValue', `${state.release} s`],['synthVolumeValue', `${Math.round(state.synthVolume * 100)}%`]].forEach(([id, text]) => $(id).textContent = text); }
function renderEngine1Effects() {
  Object.keys(state.engine1Effects).forEach((effect) => {
    const settings = state.engine1Effects[effect];
    const toggle = document.querySelector(`[data-engine1-effect="${effect}"]`);
    toggle.textContent = settings.enabled ? 'On' : 'Off';
    toggle.dataset.enabled = String(settings.enabled);
    toggle.setAttribute('aria-pressed', String(settings.enabled));
    document.querySelectorAll(`.engine1-effect-control[data-effect="${effect}"]`).forEach((control) => {
      control.value = settings[control.dataset.param];
    });
  });
  updateEngine1EffectNodes();
}
function applyState() {
  if (Array.isArray(state.tracks)) state.tracks.forEach((track) => {
    track.effects = Object.assign(defaultTrackEffects(), track.effects || {});
    track.events = Array.isArray(track.events) ? track.events : [];
  });
  if (state.synthInstrument === 'soundfont') {
    const legacyProgram = state.soundfontProgram;
    state.synthInstrument = 'webaudiofont';
    state.webAudioFontProgram = Number.isInteger(legacyProgram) ? legacyProgram : 0;
  }
  delete state.soundfontProgram;
  if (!instrumentPresets[state.synthInstrument] && state.synthInstrument !== 'webaudiofont') state.synthInstrument = 'lead';
  if (!Number.isInteger(state.webAudioFontProgram) || state.webAudioFontProgram < 0 || state.webAudioFontProgram > 127) state.webAudioFontProgram = 0;
  normalizeEngine1Effects();
  state.selectedTrack = Math.max(0, Math.min(state.selectedTrack || 0, state.tracks.length - 1));
  $('splitMode').value = state.splitMode;
  $('synthChannel').value = String(state.synthChannel);
  $('synthInstrument').value = state.synthInstrument;
  $('webAudioFontProgram').value = String(state.webAudioFontProgram);
  $('webAudioFontProgramControl').classList.toggle('hidden', state.synthInstrument !== 'webaudiofont');
  $('waveformControl').classList.toggle('hidden', state.synthInstrument === 'webaudiofont');
  $('drumKit').value = state.drumKit;
  $('waveform').value = state.waveform;
  $('bpm').value = state.bpm;
  ['octave','cutoff','resonance','attack','decay','sustain','release','synthVolume'].forEach((id) => $(id).value = state[id]);
  updateOutputs();
  renderEngine1Effects();
  renderPads();
  renderTracks();
  document.querySelectorAll('.bank-tab').forEach((button) => button.classList.toggle('active', button.dataset.bank === state.bank));
  if (audioCtx) {
    initTrackChains();
    routeEngine1ToTrack(state.selectedTrack);
    updateSynthControls();
  }
}

function loopDuration() { return 60 / Math.max(40, Number(state.bpm) || 120) * 4 * 1000; }
function recordLiveEvent(event) {
  if (!loopTimer) return;
  const track = state.tracks[state.selectedTrack];
  if (!track || !track.recording) return;
  let position = (performance.now() - loopStart) % loopDuration();
  if (position < 0) position += loopDuration();
  track.events.push({ ...event, time: position });
  saveState();
}
function startLoop() {
  initAudio();
  if (loopTimer) return;
  loopStart = performance.now();
  lastLoopPosition = -1;
  loopTimer = setInterval(playLoopTick, 20);
  $('startLoop').textContent = 'Looping';
  $('startLoop').classList.add('armed');
  state.tracks.forEach((track) => renderTrackMeter(track));
}
function stopLoop() {
  if (loopTimer) clearInterval(loopTimer);
  loopTimer = null;
  lastLoopPosition = -1;
  $('startLoop').textContent = 'Start loop';
  $('startLoop').classList.remove('armed');
  state.tracks.forEach((track) => track.recording = false);
  $('recordLoop').classList.remove('armed');
  renderTracks();
  saveState();
}
function registerOfflineSupport() {
  const status = $('offlineStatus');
  if (!('serviceWorker' in navigator)) {
    status.textContent = 'Offline cache unavailable';
    return;
  }
  navigator.serviceWorker.register('./service-worker.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      status.textContent = 'Offline cache ready';
      status.className = 'status-dot online';
    })
    .catch((error) => {
      status.textContent = 'Offline cache unavailable';
      console.error('Offline app could not be installed:', error);
    });
}
function playLoopTick() {
  const duration = loopDuration();
  const position = (performance.now() - loopStart) % duration;
  if (lastLoopPosition > position) lastLoopPosition = -1;
  state.tracks.forEach((track, trackIndex) => {
    if (track.mute || !track.loop) return;
    const hasSolo = state.tracks.some((item) => item.solo);
    if (hasSolo && !track.solo) return;
    track.events.forEach((event) => {
      if (event.time >= lastLoopPosition && event.time < position) {
        if (event.type === 'noteOn') startVoice(event.note, event.velocity, trackIndex);
        if (event.type === 'noteOff') stopVoice(event.note);
        if (event.type === 'pad') playPad(event.pad, event.velocity);
      }
    });
  });
  const progress = position / duration * 100;
  document.querySelectorAll('.loop-progress i').forEach((bar) => bar.style.width = `${progress}%`);
  lastLoopPosition = position;
}
function renderTracks() {
  const list = $('trackList');
  if (!list) return;
  list.innerHTML = '';
  state.tracks.forEach((track, index) => {
    const row = document.createElement('article');
    row.className = `track-row${index === state.selectedTrack ? ' selected' : ''}`;
    row.dataset.track = index;
    row.innerHTML = `
      <div class="track-number">${index + 1}</div>
      <div class="track-name"><input value="${track.name.replace(/"/g,'&quot;')}" aria-label="Track name"><select><option value="piano" ${track.instrument==='piano'?'selected':''}>Grand Piano</option><option value="bass" ${track.instrument==='bass'?'selected':''}>Bass</option><option value="drums" ${track.instrument==='drums'?'selected':''}>Drums</option><option value="atmosphere" ${track.instrument==='atmosphere'?'selected':''}>Atmosphere Pad</option><option value="lead" ${track.instrument==='lead'?'selected':''}>Lead Synth</option><option value="strings" ${track.instrument==='strings'?'selected':''}>Strings</option><option value="organ" ${track.instrument==='organ'?'selected':''}>Organ</option></select><div class="loop-progress"><i></i></div></div>
      <input class="track-volume" type="range" min="0" max="1" step=".01" value="${track.volume}" aria-label="Track volume">
      <button class="mute ${track.mute?'active':''}" title="Mute">M</button>
      <button class="solo ${track.solo?'active':''}" title="Solo">S</button>
      <button class="loop ${track.loop?'active':''}" title="Loop playback">L</button>
      <button class="record ${track.recording?'active':''}" title="Record loop">${track.recording?'■':'●'}</button>
      <span class="track-meter"><i></i></span>`;
    row.addEventListener('click', (event) => {
      if (event.target.closest('button,input,select')) return;
      state.selectedTrack = index;
      renderTracks();
      renderEffectsTrack();
    });
    row.querySelector('.track-name input').addEventListener('change', (event) => { track.name = event.target.value || `Track ${index + 1}`; saveState(); });
    row.querySelector('.track-name select').addEventListener('change', (event) => { track.instrument = event.target.value; saveState(); });
    row.querySelector('.track-volume').addEventListener('input', (event) => { track.volume = Number(event.target.value); if (trackChains.has(index)) trackChains.get(index).volume.gain.value = track.mute ? 0 : track.volume; saveState(); });
    row.querySelector('.mute').addEventListener('click', (event) => { event.stopPropagation(); track.mute = !track.mute; updateTrackEffectNodes(); saveState(); renderTracks(); });
    row.querySelector('.solo').addEventListener('click', (event) => { event.stopPropagation(); track.solo = !track.solo; saveState(); renderTracks(); });
    row.querySelector('.loop').addEventListener('click', (event) => { event.stopPropagation(); track.loop = !track.loop; saveState(); renderTracks(); });
    row.querySelector('.record').addEventListener('click', (event) => { event.stopPropagation(); state.tracks.forEach((item, i) => item.recording = i === index ? !item.recording : false); $('recordLoop').classList.toggle('armed', state.tracks[index].recording); saveState(); renderTracks(); });
    list.appendChild(row);
  });
  renderEffectsTrack();
}
function renderTrackMeter(track) {
  return track;
}
function renderEffectsTrack() {
  const track = state.tracks[state.selectedTrack];
  if (!track) return;
  $('effectsTrackName').textContent = `${state.selectedTrack + 1} · ${track.name}`;
  document.querySelectorAll('.effect-toggle').forEach((button) => {
    const effect = button.dataset.effect;
    button.dataset.enabled = String(track.effects[effect].enabled);
    button.textContent = track.effects[effect].enabled ? 'On' : 'Off';
  });
  document.querySelectorAll('.effect-control').forEach((control) => {
    control.value = track.effects[control.dataset.effect][control.dataset.param];
  });
}
function addTrack() {
  if (state.tracks.length >= 12) return;
  const index = state.tracks.length;
  state.tracks.push({ name: `Track ${index + 1}`, instrument: 'lead', volume: .8, mute: false, solo: false, loop: true, recording: false, events: [], effects: defaultTrackEffects() });
  if (audioCtx) initTrackChains();
  state.selectedTrack = index;
  saveState();
  renderTracks();
}
function clearTrackRecording(index) {
  state.tracks[index].events = [];
  saveState();
  renderTracks();
}

window.addEventListener('keydown', (event) => { if (event.repeat) return; const map = {'a':60,'s':62,'d':64,'f':65,'g':67,'h':69,'j':71,'k':72,'l':74,';':76}; if (map[event.key]) { startVoice(map[event.key], 110); recordLiveEvent({ type:'noteOn', note:map[event.key], velocity:110 }); } });
window.addEventListener('keyup', (event) => { const map = {'a':60,'s':62,'d':64,'f':65,'g':67,'h':69,'j':71,'k':72,'l':74,';':76}; if (map[event.key]) { stopVoice(map[event.key]); recordLiveEvent({ type:'noteOff', note:map[event.key], velocity:0 }); } });
loadState();
wireControls();
registerOfflineSupport();
createKeyboard();
applyState();
renderTracks();
refreshSavedSessions();
