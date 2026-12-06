(() => {
  const tracks = ['bgm-1.mp3', 'bgm-2.mp3'];
  const operations = ['operation-1.mp3', 'operation-2.mp3', 'operation-3.mp3'];
  const cues = {aim: 'aim.mp3', card: 'card.mp3'};
  const defaults = {music: 32, effects: 60, voice: 75};
  const labels = {music: '배경음', effects: '효과음', voice: '음성'};
  const peaks = {music: .6, effects: .75, voice: .9};
  const preferencesKey = 'target180_audio_v1';
  const playbackKey = 'target180_music_position';

  function read(storage, key) {
    try { return JSON.parse(globalThis[storage].getItem(key)); } catch { return null; }
  }

  function save(storage, key, value) {
    try { globalThis[storage].setItem(key, JSON.stringify(value)); } catch {}
  }

  function button() {
    return '<button type="button" class="game-options-button" aria-label="게임 옵션" aria-haspopup="dialog" data-game-settings><span aria-hidden="true">⚙</span></button>';
  }

  function mount(root, {base, onLobby, onQuit}) {
    const doc = root.ownerDocument;
    if (!doc?.body || typeof Audio !== 'function') return null;
    const levels = {...defaults};
    const saved = read('localStorage', preferencesKey);
    for (const channel of Object.keys(levels)) {
      const level = saved?.[channel];
      if (Number.isFinite(level)) levels[channel] = Math.max(0, Math.min(100, level));
    }
    const media = Object.fromEntries(Object.keys(levels).map(channel => [channel, new Audio()]));
    for (const element of Object.values(media)) element.preload = 'none';
    const gains = {};
    const voiceClips = new Map();
    let context, activated = false, dialog, voiceSource, voiceRequest = 0;
    let selectedTrack = -1, lastOperation = -1;

    function adjust() {
      for (const [channel, element] of Object.entries(media)) {
        const speaking = voiceSource || (!media.voice.paused && !media.voice.ended);
        const duck = channel === 'music' && speaking && levels.voice > 0 ? .42 : 1;
        const volume = levels[channel] * peaks[channel] * duck / 100;
        if (gains[channel]) gains[channel].gain.setTargetAtTime(volume, context.currentTime, .025);
        else element.volume = volume;
      }
    }

    function play(element) {
      element.play()?.catch(() => {});
    }

    function loadMusic(index, time = 0) {
      selectedTrack = index;
      media.music.src = new URL(tracks[index], base).href;
      if (time > 0) {
        media.music.addEventListener('loadedmetadata', () => {
          if (selectedTrack === index && time < media.music.duration) media.music.currentTime = time;
        }, {once: true});
      }
    }

    function startMusic() {
      if (!activated || doc.hidden || !levels.music || !media.music.paused) return;
      if (selectedTrack < 0) {
        const prior = read('sessionStorage', playbackKey);
        const resume = Number.isInteger(prior?.track) && tracks[prior.track];
        loadMusic(resume ? prior.track : Math.floor(Math.random() * tracks.length),
          resume && Number.isFinite(prior.time) ? prior.time : 0);
      }
      play(media.music);
    }

    function activate() {
      if (!activated) {
        activated = true;
        const AudioMixer = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (AudioMixer) {
          try {
            context = new AudioMixer();
            for (const [channel, element] of Object.entries(media)) {
              const gain = context.createGain();
              gain.gain.value = 0;
              context.createMediaElementSource(element).connect(gain);
              gain.connect(context.destination);
              gains[channel] = gain;
              element.volume = 1;
            }
          } catch {}
        }
      }
      if (context?.state === 'suspended') context.resume()?.catch(() => {});
      adjust();
      startMusic();
    }

    function playFile(element, url) {
      if (element.src === url) element.currentTime = 0;
      else element.src = url;
      play(element);
    }

    function stopVoice() {
      voiceRequest++;
      const source = voiceSource;
      voiceSource = null;
      source?.stop();
      media.voice.pause();
      adjust();
    }

    async function playVoice(url) {
      stopVoice();
      if (!gains.voice || url.protocol === 'file:') {
        playFile(media.voice, url.href);
        return;
      }
      const request = voiceRequest;
      try {
        if (!voiceClips.has(url.href)) {
          voiceClips.set(url.href, fetch(url).then(response => {
            if (!response.ok) throw Error('Audio download failed');
            return response.arrayBuffer();
          }).then(bytes => context.decodeAudioData(bytes)));
        }
        const buffer = await voiceClips.get(url.href);
        if (request !== voiceRequest || doc.hidden || !levels.voice) return;
        const source = context.createBufferSource();
        const clipGain = context.createGain();
        let peak = 0;
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const samples = buffer.getChannelData(channel);
          for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
        }
        clipGain.gain.value = peak ? Math.min(1.3, .7 / peak) : 1;
        source.buffer = buffer;
        source.connect(clipGain);
        clipGain.connect(gains.voice);
        source.onended = () => {
          source.disconnect();
          clipGain.disconnect();
          if (voiceSource === source) voiceSource = null;
          adjust();
        };
        voiceSource = source;
        source.start();
        adjust();
      } catch {
        voiceClips.delete(url.href);
        if (request === voiceRequest && !doc.hidden && levels.voice) playFile(media.voice, url.href);
      }
    }

    function cue(name) {
      if (!activated || doc.hidden) return;
      const channel = name === 'operation' ? 'voice' : 'effects';
      if (!levels[channel]) return;
      let file = cues[name];
      if (channel === 'voice') {
        const options = operations.map((_,i) => i).filter(i => i !== lastOperation);
        lastOperation = options[Math.floor(Math.random() * options.length)];
        file = operations[lastOperation];
      }
      if (!file) return;
      const url = new URL(file, base);
      if (channel === 'voice') playVoice(url);
      else playFile(media[channel], url.href);
    }

    media.music.addEventListener('ended', () => {
      loadMusic((selectedTrack + 1) % tracks.length);
      startMusic();
    });
    for (const event of ['play', 'pause', 'ended', 'error']) media.voice.addEventListener(event, adjust);
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) {
        stopVoice();
        media.effects.pause();
        media.music.pause();
      }
      else startMusic();
    });
    globalThis.addEventListener('pagehide', () => {
      if (selectedTrack >= 0) save('sessionStorage', playbackKey, {track: selectedTrack, time: media.music.currentTime});
    });

    const toolbar = doc.createElement('div');
    toolbar.className = 'game-options-toolbar';
    toolbar.innerHTML = button();
    const nav = doc.querySelector('.top nav');
    if (nav) nav.append(toolbar);
    else root.before(toolbar);

    function open() {
      if (!dialog) {
        dialog = doc.createElement('dialog');
        dialog.className = 'game-options-dialog';
        dialog.setAttribute('aria-labelledby', 'game-options-title');
        dialog.innerHTML = `<header><h2 id="game-options-title">옵션</h2>
          <form method="dialog"><button type="submit">닫기</button></form></header>
          <div class="game-audio-sliders">${Object.keys(levels).map(channel => `<label>
            <span>${labels[channel]}</span><output>${levels[channel]}%</output>
            <input type="range" min="0" max="100" value="${levels[channel]}" data-mix="${channel}">
          </label>`).join('')}</div>
          <footer><button type="button" data-game-nav="lobby">로비로</button>
          <button type="button" data-game-nav="quit">게임 종료</button></footer>`;
        doc.body.append(dialog);
        dialog.addEventListener('input', event => {
          const channel = event.target.dataset.mix;
          if (!Object.hasOwn(levels, channel)) return;
          levels[channel] = Number(event.target.value);
          event.target.closest('label').querySelector('output').value = levels[channel] + '%';
          save('localStorage', preferencesKey, levels);
          if (channel === 'music') {
            if (levels.music) startMusic();
            else media.music.pause();
          } else if (!levels[channel]) {
            if (channel === 'voice') stopVoice();
            else media[channel].pause();
          }
          adjust();
        });
        dialog.addEventListener('click', event => {
          const target = event.target.closest('[data-game-nav]');
          if (!target) return;
          if (target.dataset.gameNav === 'lobby') onLobby();
          else if (onQuit()) dialog.close();
        });
      }
      if (!dialog.open) dialog.showModal();
    }

    doc.addEventListener('click', event => {
      if (event.isTrusted) activate();
      if (event.target.closest?.('[data-game-settings]')) open();
    }, true);

    return {
      cue,
      raise() {
        if (!dialog?.open || !root.querySelector('.turn-dialog[open]')) return;
        const active = doc.activeElement;
        dialog.close();
        dialog.showModal();
        if (dialog.contains(active)) active.focus({preventScroll: true});
      },
    };
  }

  globalThis.Target180Audio = {button, mount};
})();
