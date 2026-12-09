import { Asset } from 'expo-asset';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppState, Platform } from 'react-native';

export type AudioAsset = number | string;
export type AudioChannel = 'background' | 'cue';

type Track = {
  source: AudioAsset;
  loop: boolean;
  positionMs: number;
  volume: () => number;
  playback?: Playback;
};

type Playback = {
  startupTimer?: ReturnType<typeof setTimeout>;
  gainTimer?: ReturnType<typeof setInterval>;
  position?: () => number;
  dispose?: () => void;
};

type WebAudio = {
  context: AudioContext;
  buffers: Map<AudioAsset, AudioBuffer>;
  resuming?: Promise<void>;
};

const PLAYBACK_TIMEOUT_MS = 8_000;
const FADE_IN_MS = 320;
const GAIN_INTERVAL_MS = 32;
const MAX_CACHED_BUFFERS = 3;

export function canPlayAudio() {
  return AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
}

export function clampLevel(level: number) {
  return Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
}

export function smoothRamp(progress: number) {
  const value = clampLevel(progress);
  return value * value * (3 - 2 * value);
}

function positionInTrack(positionMs: number, durationMs: number, loop: boolean) {
  if (durationMs <= 0) return positionMs;
  return loop ? positionMs % durationMs : Math.min(positionMs, durationMs);
}

export function createSessionAudioEngine(onTrackEnded: (channel: AudioChannel, failed: boolean) => void) {
  const tracks = new Map<AudioChannel, Track>();
  let web: WebAudio | undefined;
  let nativeMode: Promise<void> | undefined;

  function getWebAudio() {
    web ??= { context: new AudioContext(), buffers: new Map() };
    return web;
  }

  function resumeWebAudio(browser: WebAudio, gesture = false) {
    if (browser.context.state === 'running') return Promise.resolve();
    if (!gesture && browser.resuming) return browser.resuming;

    const request = browser.context.resume().finally(() => {
      if (browser.resuming === request) browser.resuming = undefined;
    });
    browser.resuming = request;
    return request;
  }

  function unlock() {
    if (Platform.OS !== 'web' || !canPlayAudio() || typeof AudioContext === 'undefined') return;

    try {
      void resumeWebAudio(getWebAudio(), true).catch(() => undefined);
    } catch {
      // A selected track reports an error if audio setup is unavailable.
    }
  }

  function disposePlayback(track: Track, rememberPosition = false) {
    const playback = track.playback;
    if (!playback) return;

    track.playback = undefined;
    if (rememberPosition) track.positionMs = playback.position?.() ?? track.positionMs;
    clearTimeout(playback.startupTimer);
    clearInterval(playback.gainTimer);
    playback.dispose?.();
  }

  function stopChannel(channel: AudioChannel) {
    const track = tracks.get(channel);
    tracks.delete(channel);
    if (track) disposePlayback(track);
  }

  function stop() {
    stopChannel('background');
    stopChannel('cue');
  }

  function dispose() {
    stop();
    if (web) {
      void web.context.close().catch(() => undefined);
      web = undefined;
    }
    nativeMode = undefined;
  }

  function startTrack(channel: AudioChannel, track: Track) {
    if (track.playback || !canPlayAudio()) return;

    const playback: Playback = {};
    track.playback = playback;

    const isCurrent = () => tracks.get(channel) === track && track.playback === playback;
    const finish = (failed: boolean) => {
      if (!isCurrent()) return;
      stopChannel(channel);
      onTrackEnded(channel, failed);
    };
    const reportError = () => finish(true);

    function startGain(updateGain: (level: number) => void) {
      if (!isCurrent() || playback.gainTimer !== undefined) return;

      clearTimeout(playback.startupTimer);
      const readyAt = performance.now();
      let previousGain = -1;

      const tick = () => {
        if (!isCurrent()) return;

        // A loop eases in without masking the attack of a short cue.
        const fadeIn = track.loop ? smoothRamp((performance.now() - readyAt) / FADE_IN_MS) : 1;
        const gain = clampLevel(track.volume()) * fadeIn;
        if (gain !== previousGain) {
          updateGain(gain);
          previousGain = gain;
        }
      };

      playback.gainTimer = setInterval(tick, GAIN_INTERVAL_MS);
      tick();
    }

    async function loadWebBuffer(browser: WebAudio, signal: AbortSignal) {
      const cached = browser.buffers.get(track.source);
      if (cached) return cached;

      const uri = typeof track.source === 'string' ? track.source : Asset.fromModule(track.source).uri;
      const response = await fetch(uri, { signal });
      if (!response.ok) throw new Error('Could not load audio.');
      const buffer = await browser.context.decodeAudioData(await response.arrayBuffer());

      if (isCurrent()) {
        if (browser.buffers.size >= MAX_CACHED_BUFFERS) {
          const oldest = browser.buffers.keys().next();
          if (!oldest.done) browser.buffers.delete(oldest.value);
        }
        browser.buffers.set(track.source, buffer);
      }

      return buffer;
    }

    function startWeb() {
      const browser = getWebAudio();
      const { context } = browser;
      const download = new AbortController();
      let source: AudioBufferSourceNode | undefined;
      let gainNode: GainNode | undefined;

      playback.dispose = () => {
        download.abort();
        if (source) {
          source.onended = null;
          source.stop();
          source.disconnect();
        }
        gainNode?.disconnect();
      };

      // The first resume runs synchronously in the sound-selection gesture.
      void Promise.all([resumeWebAudio(browser), loadWebBuffer(browser, download.signal)]).then(([, buffer]) => {
        if (!isCurrent() || !canPlayAudio()) return;

        const durationMs = buffer.duration * 1000;
        const offset = positionInTrack(track.positionMs, durationMs, track.loop);
        if (!track.loop && offset >= durationMs) {
          finish(false);
          return;
        }

        const gain = context.createGain();
        gainNode = gain;
        gain.gain.value = track.loop ? 0 : clampLevel(track.volume());
        gain.connect(context.destination);

        const player = context.createBufferSource();
        player.buffer = buffer;
        player.loop = track.loop;
        player.connect(gain);
        if (!track.loop) player.onended = () => finish(false);

        const startedAt = context.currentTime;
        player.start(0, offset / 1000);
        source = player;
        playback.position = () => positionInTrack(offset + (context.currentTime - startedAt) * 1000, durationMs, track.loop);

        // GainNode also controls volume on iOS web where HTML audio volume does not work.
        startGain((level) => {
          const at = context.currentTime;
          gain.gain.cancelScheduledValues(at);
          if (level === 0) gain.gain.setValueAtTime(0, at);
          else gain.gain.setTargetAtTime(level, at, 0.012);
        });
      }).catch(reportError);
    }

    function startNative() {
      const player = createAudioPlayer(track.source, { updateInterval: 100 });
      playback.dispose = () => player.release();
      player.loop = track.loop;
      player.volume = track.loop ? 0 : clampLevel(track.volume());

      let seekPending = track.positionMs > 0;
      let positionReady = !seekPending;
      function playFromPosition() {
        if (!isCurrent() || !seekPending || !player.isLoaded) return;

        seekPending = false;
        const durationMs = player.duration * 1000;
        const offset = positionInTrack(track.positionMs, durationMs, track.loop);
        if (!track.loop && durationMs > 0 && offset >= durationMs) {
          finish(false);
          return;
        }

        void player.seekTo(offset / 1000, 0, 0).then(() => {
          if (!isCurrent() || !canPlayAudio()) return;
          positionReady = true;
          player.play();
        }).catch(reportError);
      }

      const status = player.addListener('playbackStatusUpdate', ({ error, isLoaded, playing, didJustFinish }) => {
        if (!isCurrent()) return;

        if (error) reportError();
        else if (!track.loop && didJustFinish) finish(false);
        else if (isLoaded && seekPending) playFromPosition();
        else if (isLoaded && playing) startGain((level) => { player.volume = level; });
      });

      playback.dispose = () => {
        status.remove();
        player.pause();
        // Releasing keeps Expo Audio from reviving a paused sound on foreground.
        player.release();
      };
      playback.position = () => player.isLoaded && positionReady ? player.currentTime * 1000 : track.positionMs;

      if (seekPending) playFromPosition();
      else player.play();
    }

    function launch() {
      if (!isCurrent() || !canPlayAudio()) return;
      try {
        if (Platform.OS === 'web') startWeb();
        else startNative();
      } catch {
        reportError();
      }
    }

    playback.startupTimer = setTimeout(reportError, PLAYBACK_TIMEOUT_MS);
    if (Platform.OS === 'ios') {
      // Play an intentionally enabled track even if the iPhone is in Silent mode.
      nativeMode ??= setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' })
        .catch((error) => {
          nativeMode = undefined;
          throw error;
        });
      void nativeMode.then(launch, reportError);
    } else {
      launch();
    }
  }

  return {
    unlock,
    stop,
    dispose,
    stopChannel,
    play(channel: AudioChannel, source: AudioAsset, loop: boolean, offsetMs: number, volume: () => number, paused: boolean) {
      const previous = tracks.get(channel);
      if (loop && previous?.loop && previous.source === source) {
        if (!paused) startTrack(channel, previous);
        return;
      }

      stopChannel(channel);
      const positionMs = Number.isFinite(offsetMs) ? Math.max(0, offsetMs) : 0;
      const track = { source, loop, positionMs, volume };
      tracks.set(channel, track);
      if (!paused) startTrack(channel, track);
    },
    pause() {
      for (const track of tracks.values()) disposePlayback(track, true);
    },
    resume() {
      for (const [channel, track] of tracks) startTrack(channel, track);
    },
  };
}
