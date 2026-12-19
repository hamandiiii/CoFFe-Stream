import Hls from 'hls.js';
import {
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactVideoProps, VideoRef } from 'react-native-video';

/**
 * Web / Windows player.
 *
 * We deliberately do NOT use `react-native-video`'s web build here: it wraps
 * the element with `unstable_createElement` from react-native-web, which was
 * removed in react-native-web 0.21. Rendering it throws and React unmounts
 * the whole tree (a black window). Instead this component owns a plain
 * `<video>` element and implements the small slice of the `VideoRef` surface
 * the app actually uses.
 *
 * Chromium has no native HLS, and every stream the scraper finds is an
 * `.m3u8`, so HLS is handed to hls.js. Desktop only: when Chromium cannot
 * play a source (MKV, HEVC, AC3/DTS) or an origin rejects the request
 * (missing Referer/cookies), the component escalates to the shell's FFmpeg
 * compatibility engine (`window.coffeDesktop.preparePlayback`) and swaps in
 * the URL it returns - a header-aware HLS proxy, a live HLS relay, or a
 * converted local MP4 - without leaving the player.
 */

type Override = { uri: string; hls: boolean } | null;

type AudioTrackView = {
  index: number;
  title: string;
  language?: string;
};

type Preparing = { percent: number | null; label: string };

type PlaybackErrorKind =
  | 'network'
  | 'headers'
  | 'decode'
  | 'ffmpeg'
  | 'unsupported'
  | 'unknown';

type PlaybackErrorInfo = {
  kind: PlaybackErrorKind;
  title: string;
  detail: string;
};

const ERROR_CODES: Record<PlaybackErrorKind, number> = {
  network: 1,
  headers: 2,
  decode: 3,
  ffmpeg: 4,
  unsupported: 5,
  unknown: 0,
};

const ERROR_TEXT: Record<PlaybackErrorKind, { title: string; detail: string }> = {
  network: {
    title: 'مشكلة في الشبكة',
    detail: 'تعذر تحميل البث. تحقق من الاتصال ثم أعد المحاولة.',
  },
  headers: {
    title: 'المصدر رفض الطلب',
    detail: 'هذا المصدر يتطلب ترويسات/صلاحيات غير متاحة حاليًا.',
  },
  decode: {
    title: 'تعذر تشغيل هذا الفيديو',
    detail: 'قد يكون الترميز غير مدعوم في هذا المتصفح. جرّب مصدرًا آخر.',
  },
  ffmpeg: {
    title: 'تعذر تجهيز التشغيل',
    detail: 'فشل محرك التوافق المحلي لهذا المصدر.',
  },
  unsupported: {
    title: 'المصدر غير مدعوم',
    detail: 'هذا المصدر لا يعمل على هذه المنصة.',
  },
  unknown: {
    title: 'حدث خطأ أثناء التشغيل',
    detail: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
  },
};

const classifyError = (raw: string): PlaybackErrorKind => {
  const value = raw.toLowerCase();
  if (/ffmpeg|compat|transcod|relay/.test(value)) return 'ffmpeg';
  if (/referer|origin|cookie|forbidden|401|403|header/.test(value)) return 'headers';
  if (/decode|codec|hevc|h265|h\.265|ac3|eac3|dts|mediaerror|buffer/.test(value)) {
    return 'decode';
  }
  if (/network|manifest|load|timeout|fetch|404|500|fragment/.test(value)) {
    return 'network';
  }
  if (/unsupported|notsupported|not supported/.test(value)) return 'unsupported';
  return 'unknown';
};

const errorInfo = (raw: string, forced?: PlaybackErrorKind): PlaybackErrorInfo => {
  const kind = forced ?? classifyError(raw);
  return { kind, ...ERROR_TEXT[kind] };
};

const isHlsUri = (uri: string, type?: string): boolean => {
  if (!uri) return false;
  if (type === 'm3u8') return true;
  return /\.m3u8(\?|$)/i.test(uri) || /[?&]type=m3u8\b/i.test(uri);
};

/** Absolute URL for the bridge (the shell rejects relative ones). */
const absolutize = (uri: string): string => {
  try {
    return new URL(uri, window.location.origin).toString();
  } catch {
    return uri;
  }
};

const isCompatUrl = (uri: string): boolean =>
  /\/(?:__hls|__relay|__compat)\//.test(uri);

/** AsyncStorage web persists plain JSON under the same key. */
const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/** hls.js audio tracks -> the shape `react-native-video` consumers expect. */
const toNativeAudioTracks = (tracks: AudioTrackView[]) =>
  tracks.map((track) => ({
    index: track.index,
    title: track.title,
    language: track.language,
  }));

/** RN `resizeMode` -> CSS `object-fit`. */
const OBJECT_FIT: Record<string, CSSProperties['objectFit']> = {
  contain: 'contain',
  cover: 'cover',
  stretch: 'fill',
  none: 'none',
};

const HlsVideo = forwardRef<VideoRef, ReactVideoProps>((props, ref) => {
  const elementRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [hlsAudioTracks, setHlsAudioTracks] = useState<AudioTrackView[]>([]);
  const hlsAudioTracksRef = useRef<AudioTrackView[]>([]);

  /** Escalation result (compat proxy / relay / converted file). */
  const [override, setOverride] = useState<Override>(null);
  const [failed, setFailed] = useState(false);
  const [preparing, setPreparing] = useState<Preparing | null>(null);
  const [error, setError] = useState<PlaybackErrorInfo | null>(null);
  /** Incremented by retry so the same URL is reloaded from scratch. */
  const [reloadKey, setReloadKey] = useState(0);

  const mountedRef = useRef(true);
  const attemptsRef = useRef(0);
  const attemptedRef = useRef(new Set<string>());
  const inFlightRef = useRef(false);
  /** Last source whose required headers were already prepared by the shell. */
  const preflightedRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  const shellErrorRef = useRef<string | null>(null);
  const failureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const sourceObject =
    typeof props.source === 'object' && props.source !== null
      ? props.source
      : null;
  const originalUri =
    typeof sourceObject?.uri === 'string' ? sourceObject.uri : '';
  const headers = sourceObject?.headers as
    | Record<string, string>
    | undefined;
  const headersRef = useRef(headers);
  headersRef.current = headers;
  const originalHls = isHlsUri(originalUri, sourceObject?.type);

  const effective = override;
  const uri = effective?.uri ?? originalUri;
  const hls = effective ? effective.hls : originalHls;

  const uriRef = useRef(uri);
  uriRef.current = uri;
  const originalRef = useRef(originalUri);
  originalRef.current = originalUri;

  /** Forget every recovery attempt; a retry or episode switch starts fresh. */
  const resetRecovery = useCallback(() => {
    generationRef.current += 1;
    attemptsRef.current = 0;
    attemptedRef.current.clear();
    shellErrorRef.current = null;
    inFlightRef.current = false;
    if (failureTimerRef.current) {
      clearTimeout(failureTimerRef.current);
      failureTimerRef.current = null;
    }
    setOverride(null);
    setFailed(false);
    setPreparing(null);
    setError(null);
  }, []);

  const failWith = useCallback(
    (detail: string, forced?: PlaybackErrorKind) => {
      if (!mountedRef.current) return;
      setPreparing(null);
      setFailed(true);
      const raw = shellErrorRef.current || detail;
      const info = errorInfo(raw, forced);
      setError(info);
      if (failureTimerRef.current) clearTimeout(failureTimerRef.current);
      const report = () => {
        propsRef.current.onError?.({
          error: {
            code: ERROR_CODES[info.kind],
            errorString: raw,
            localizedDescription: `${info.title}. ${info.detail}`,
            domain: 'coffe-desktop-playback',
          },
        } as never);
      };
      // Keep the categorized card visible briefly before PlayerCore's server
      // failover unmounts this player.
      if (window.coffeDesktop?.isDesktop) {
        failureTimerRef.current = setTimeout(report, 1500);
      } else {
        report();
      }
    },
    [],
  );

  const retry = useCallback(() => {
    resetRecovery();
    setReloadKey((value) => value + 1);
  }, [resetRecovery]);

  /**
   * Ask the shell for a playable variant of the current URL. Only called after
   * a real playback error. Returns `true` when an override was installed.
   */
  const escalate = useCallback(
    async (mode: 'proxy' | 'relay', cause: string): Promise<boolean> => {
      const desktop =
        typeof window !== 'undefined' ? window.coffeDesktop : undefined;
      if (!desktop?.preparePlayback) return false;
      if (inFlightRef.current || attemptsRef.current >= 2) return false;

      const current = uriRef.current;
      if (!current) return false;
      // A shell URL cannot be escalated again: fall back to the original URL.
      const base = isCompatUrl(current) ? originalRef.current : current;
      if (!base || isCompatUrl(base)) return false;
      const key = `${base}|${mode}`;
      if (attemptedRef.current.has(key)) return false;

      attemptedRef.current.add(key);
      attemptsRef.current += 1;
      inFlightRef.current = true;
      const generation = generationRef.current;

      setPreparing({
        percent: null,
        label:
          mode === 'proxy'
            ? 'جارٍ تمرير البث عبر خادم التوافق...'
            : 'جارٍ تجهيز صيغة متوافقة...',
      });

      try {
        const result = await desktop.preparePlayback({
          url: absolutize(base),
          headers: headersRef.current,
          mode,
          kind: isHlsUri(base) ? 'hls' : undefined,
          onlyProxy: mode === 'proxy',
          cause,
          requestId: `${generation}-${attemptsRef.current}`,
        });
        if (!mountedRef.current || generation !== generationRef.current) {
          return false;
        }
        if (!result?.ok || !result.url) {
          shellErrorRef.current = result?.error || null;
          setPreparing(null);
          return false;
        }
        if (result.url === current || result.url === base) {
          setPreparing(null);
          return false;
        }
        shellErrorRef.current = null;
        setPreparing(null);
        setFailed(false);
        setError(null);
        setOverride({ uri: result.url, hls: result.kind === 'hls' });
        return true;
      } catch (err) {
        if (mountedRef.current) {
          shellErrorRef.current =
            err instanceof Error && err.message ? err.message : String(err);
          setPreparing(null);
        }
        return false;
      } finally {
        inFlightRef.current = false;
      }
    },
    [],
  );

  // A new source is a fresh start: forget the previous overrides/attempts so
  // switching episodes can escalate again.
  useEffect(() => {
    resetRecovery();
  }, [originalUri, resetRecovery]);

  /**
   * Chromium forbids XHR from setting `Referer` / `Origin`, so an HLS source
   * that needs them always gets a bare request (403) when hls.js loads it
   * directly. Before the first play attempt, ask the shell's header-aware HLS
   * proxy for a playable URL. This is still hls.js playback — no FFmpeg is
   * started here — and only runs when the resolver supplied headers. If the
   * proxy cannot fetch the manifest, the original URL is left in place and the
   * normal error/escalation path takes over.
   */
  const headerKey = JSON.stringify(headers ?? null);
  useEffect(() => {
    const desktop =
      typeof window !== 'undefined' ? window.coffeDesktop : undefined;
    if (!desktop?.isDesktop || !desktop.preparePlayback) return;
    if (!originalHls || !originalUri || !headers || !Object.keys(headers).length) {
      return;
    }
    if (preflightedRef.current === `${originalUri}|${headerKey}`) return;
    preflightedRef.current = `${originalUri}|${headerKey}`;

    let cancelled = false;
    const generation = generationRef.current;
    void desktop
      .preparePlayback({
        url: absolutize(originalUri),
        headers,
        mode: 'proxy',
        kind: 'hls',
        onlyProxy: true,
        cause: 'hls-required-headers',
        requestId: `preflight-${generation}`,
      })
      .then((result) => {
        if (
          cancelled ||
          !mountedRef.current ||
          generation !== generationRef.current ||
          !result?.ok ||
          !result.url ||
          !isCompatUrl(result.url)
        ) {
          return;
        }
        setOverride({ uri: result.url, hls: result.kind === 'hls' });
      })
      .catch(() => {
        /* Keep the original URL; real errors still trigger escalation. */
      });
    return () => {
      cancelled = true;
    };
  }, [originalUri, originalHls, headerKey]);

  // Conversion/relay progress from the shell. Only the source this instance is
  // currently trying to fix matters.
  useEffect(() => {
    const subscribe = window.coffeDesktop?.onCompatProgress;
    if (!subscribe) return;
    return subscribe((progress) => {
      if (!mountedRef.current) return;
      if (
        progress.source !== originalRef.current &&
        progress.source !== uriRef.current
      ) {
        return;
      }
      if (progress.phase === 'error') {
        shellErrorRef.current = progress.message || shellErrorRef.current;
        setPreparing(null);
        return;
      }
      setPreparing({
        percent: typeof progress.percent === 'number' ? progress.percent : null,
        label: progress.message || 'جارٍ تجهيز صيغة متوافقة...',
      });
    });
  }, []);

  // Stop a conversion that is still running when the player goes away.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (failureTimerRef.current) clearTimeout(failureTimerRef.current);
      const desktop = window.coffeDesktop;
      if (desktop?.compatCancel) void desktop.compatCancel(originalRef.current);
    };
  }, []);

  const handleElementError = useCallback(() => {
    if (hlsRef.current) return;
    const raw = elementRef.current?.error?.message || 'Playback failed';
    void escalate('relay', 'element-error').then((switched) => {
      if (switched) return;
      failWith(raw, raw.toLowerCase().includes('not supported') ? 'decode' : undefined);
    });
  }, [escalate, failWith]);

  // Load / unload the media element whenever the (possibly overridden) URL
  // changes.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    hlsAudioTracksRef.current = [];
    setHlsAudioTracks([]);

    propsRef.current.onLoadStart?.({
      isNetwork: true,
      type: 'unknown',
      uri,
    });

    if (!uri) {
      element.removeAttribute('src');
      element.load();
      return;
    }

    if (hls) {
      element.removeAttribute('src');

      // Safari (and any browser with native HLS) needs no help.
      if (element.canPlayType('application/vnd.apple.mpegurl')) {
        element.src = uri;
        return;
      }
      if (!Hls.isSupported()) {
        failWith('HLS is not supported by this browser');
        return;
      }

      setFailed(false);
      const instance = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 90,
        manifestLoadingTimeOut: 20000,
        fragLoadingTimeOut: 45000,
      });
      hlsRef.current = instance;

      let networkRetries = 0;
      let mediaRecovered = false;

      instance.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) {
          // hls.js retries 401/403 many times before marking an error fatal,
          // which used to leave the player silently stuck for over a minute.
          // An auth rejection is an immediate, real playback error: try the
          // shell's header-aware proxy right away (FFmpeg is not involved).
          const status = Number(data.response?.code || 0);
          if (status === 401 || status === 403) {
            void escalate('proxy', `hls-http-${status}`).then((switched) => {
              if (!switched) failWith(data.details || `HTTP ${status}`, 'headers');
            });
          }
          return;
        }

        // Transient network/media faults are recoverable once; after that the
        // compatibility engine gets a chance (headers proxy, then transcode).
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          networkRetries += 1;
          if (networkRetries <= 1) {
            instance.startLoad();
            return;
          }
          void escalate('proxy', 'hls-network-fatal').then((switched) => {
            if (!switched) failWith(data.details || 'HLS network error', 'network');
          });
          return;
        }

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          if (!mediaRecovered) {
            mediaRecovered = true;
            instance.recoverMediaError();
            return;
          }
          void escalate('relay', 'hls-media-fatal').then((switched) => {
            if (!switched) failWith(data.details || 'HLS media error', 'decode');
          });
          return;
        }

        void escalate('relay', 'hls-other-fatal').then((switched) => {
          if (!switched) failWith(data.details || 'HLS playback failed');
        });
      });

      instance.on(Hls.Events.MANIFEST_PARSED, () => {
        try { instance.startLoad(-1); } catch { /* noop */ }
        if (!propsRef.current.paused) {
          element.play().catch(() => {
            /* autoplay can be denied; the user can press play */
          });
        }
      });

      // Surface embedded HLS audio tracks through the same callback the
      // native player uses, so the shared settings drawer can offer them.
      const emitAudioTracks = () => {
        const tracks: AudioTrackView[] = (instance.audioTracks || []).map(
          (track, index) => ({
            index,
            title: track.name || track.lang || `Track ${index + 1}`,
            language: track.lang || undefined,
          }),
        );
        hlsAudioTracksRef.current = tracks;
        setHlsAudioTracks(tracks);
        propsRef.current.onAudioTracks?.({
          audioTracks: toNativeAudioTracks(tracks),
        } as never);
      };
      instance.on(Hls.Events.AUDIO_TRACKS_UPDATED, emitAudioTracks);
      instance.on(Hls.Events.AUDIO_TRACK_SWITCHED, emitAudioTracks);

      instance.loadSource(uri);
      instance.attachMedia(element);

      return () => {
        instance.destroy();
        if (hlsRef.current === instance) hlsRef.current = null;
      };
    }

    setFailed(false);
    element.src = uri;
    return () => {
      element.removeAttribute('src');
      element.load();
    };
  }, [uri, hls, reloadKey, escalate, failWith]);

  // Keep play/pause in sync.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    if (props.paused) element.pause();
    else element.play().catch(() => {});
  }, [props.paused, uri]);

  // Volume / rate / loop / mute.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const volume = props.volume;
    if (typeof volume === 'number' && Number.isFinite(volume)) {
      element.volume = Math.max(0, Math.min(1, volume));
    }
    if (typeof props.muted === 'boolean') element.muted = props.muted;
    if (props.repeat != null) element.loop = !!props.repeat;
    const rate = props.rate;
    if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
      element.playbackRate = rate;
    }
  }, [props.volume, props.muted, props.repeat, props.rate, uri]);

  // Picture-in-picture status, mirroring the native event name.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const notify = (isActive: boolean) => () =>
      propsRef.current.onPictureInPictureStatusChanged?.({ isActive });
    const enter = notify(true);
    const leave = notify(false);
    element.addEventListener('enterpictureinpicture', enter);
    element.addEventListener('leavepictureinpicture', leave);
    return () => {
      element.removeEventListener('enterpictureinpicture', enter);
      element.removeEventListener('leavepictureinpicture', leave);
    };
  }, []);

  // Honour the quality picker: map the app's `selectedVideoTrack` onto an
  // hls.js level so "1080p" means 1080p instead of whatever ABR chose.
  useEffect(() => {
    const instance = hlsRef.current;
    if (!instance) return;
    const selected = props.selectedVideoTrack as
      | { type?: string; value?: unknown }
      | undefined;
    if (!selected) return;

    if (selected.type === 'auto') {
      instance.currentLevel = -1;
      return;
    }
    if (selected.type === 'index') {
      const index = Number(selected.value);
      if (Number.isFinite(index) && index >= 0) instance.currentLevel = index;
      return;
    }
    if (selected.type === 'resolution') {
      const target = Number(selected.value);
      if (!Number.isFinite(target) || !instance.levels?.length) return;
      let best = -1;
      let bestDelta = Infinity;
      instance.levels.forEach((level, index) => {
        const delta = Math.abs((level.height || 0) - target);
        if (delta < bestDelta) {
          bestDelta = delta;
          best = index;
        }
      });
      if (best >= 0) instance.currentLevel = best;
    }
  }, [props.selectedVideoTrack, uri]);

  // Honour the shared audio picker. Language is checked first so the choice
  // survives a server/source switch that renumbers the tracks.
  useEffect(() => {
    const instance = hlsRef.current;
    if (!instance) return;
    const selected = props.selectedAudioTrack as
      | { type?: string; value?: unknown }
      | undefined;
    if (!selected) return;

    if (selected.type === 'auto' || selected.type === 'disabled') {
      instance.audioTrack = -1;
      return;
    }
    if (selected.type === 'index') {
      const index = Number(selected.value);
      if (
        Number.isFinite(index) &&
        index >= 0 &&
        index < (instance.audioTracks?.length ?? 0)
      ) {
        instance.audioTrack = index;
      }
      return;
    }
    if (selected.type === 'language') {
      const language = String(selected.value ?? '').trim().toLowerCase();
      const index = instance.audioTracks?.findIndex(
        (track) => (track.lang || '').trim().toLowerCase() === language,
      );
      if (index != null && index >= 0) instance.audioTrack = index;
    }
  }, [props.selectedAudioTrack, uri, hlsAudioTracks]);

  const setFullscreenMode = useCallback((value: boolean) => {
    const desktop = window.coffeDesktop;
    if (desktop?.setFullscreen) {
      void desktop.setFullscreen(value);
      return;
    }
    if (value) void elementRef.current?.requestFullscreen?.();
    else if (document.fullscreenElement) void document.exitFullscreen();
  }, []);

  // Desktop-only probe surface. Never stores header values.
  useEffect(() => {
    if (!window.coffeDesktop?.isDesktop) return;
    const probe = {
      getState: () => ({
        originalUri: originalRef.current,
        effectiveUri: uriRef.current,
        hls,
        generation: generationRef.current,
        escalationCount: attemptsRef.current,
        attemptedModes: [...attemptedRef.current],
        inFlight: inFlightRef.current,
        errorKind: error?.kind ?? null,
        errorMessage: error?.detail ?? null,
        playbackRate: elementRef.current?.playbackRate ?? 0,
        pipSupported:
          typeof document !== 'undefined' &&
          !!document.pictureInPictureEnabled,
        pipActive:
          typeof document !== 'undefined' && !!document.pictureInPictureElement,
        audioTracks: hlsAudioTracksRef.current.map((track) => ({ ...track })),
        selectedAudioTrack: hlsRef.current?.audioTrack ?? null,
        playerPreferences: readJson('flick.playerPreferences'),
        subtitleSettings: readJson('flick.subtitleSettings'),
      }),
      forceError: (input: { details?: string; kind?: PlaybackErrorKind }) => {
        failWith(input.details || 'Forced desktop player error', input.kind);
      },
      setFullscreen: (value: boolean) => setFullscreenMode(value),
      retry,
    };
    window.__coffeDesktopPlayer = probe;
    return () => {
      delete window.__coffeDesktopPlayer;
    };
  }, [error, failWith, hls, retry, setFullscreenMode]);

  useImperativeHandle(
    ref,
    () =>
      ({
        seek: (seconds: number) => {
          const element = elementRef.current;
          if (!element) return;
          try {
            element.currentTime = Math.max(0, Number(seconds) || 0);
          } catch {
            /* metadata not ready yet */
          }
        },
        getCurrentPosition: async () =>
          elementRef.current?.currentTime ?? 0,
        setSource: (source: { uri?: string; type?: string } | null) => {
          const next = source?.uri;
          if (!next || next === originalRef.current || next === uriRef.current) {
            return;
          }
          // A genuinely different source is a new playback generation.
          resetRecovery();
          setOverride({ uri: next, hls: isHlsUri(next, source?.type) });
        },
        pause: () => elementRef.current?.pause(),
        resume: () => {
          elementRef.current?.play().catch(() => {});
        },
        setVolume: (volume: number) => {
          const element = elementRef.current;
          if (element) element.volume = Math.max(0, Math.min(1, volume));
        },
        presentFullscreenPlayer: () => setFullscreenMode(true),
        dismissFullscreenPlayer: () => setFullscreenMode(false),
        setFullScreen: (value: boolean) => setFullscreenMode(value),
        enterPictureInPicture: () => {
          const element = elementRef.current as
            | (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> })
            | null;
          void element?.requestPictureInPicture?.();
        },
        exitPictureInPicture: () => {
          if (document.pictureInPictureElement) {
            void document.exitPictureInPicture();
          }
        },
        nativeHtmlVideoRef: elementRef,
      }) as unknown as VideoRef,
    [resetRecovery, setFullscreenMode],
  );

  const objectFit =
    OBJECT_FIT[String(props.resizeMode ?? 'contain')] ?? 'contain';

  const videoStyle: CSSProperties = {
    width: '100%',
    height: '100%',
    display: 'block',
    objectFit,
    backgroundColor: '#000',
  };

  const overlay = error ? (
    <View
      style={styles.overlay}
      pointerEvents="auto"
      testID="desktop-player-error"
      accessibilityRole="alert"
    >
      <View style={styles.card}>
        <Text style={styles.title}>{error.title}</Text>
        <Text style={styles.detail}>{error.detail}</Text>
        <Pressable style={styles.button} onPress={retry} accessibilityRole="button">
          <Text style={styles.buttonText}>إعادة المحاولة</Text>
        </Pressable>
      </View>
    </View>
  ) : preparing ? (
    <View style={styles.overlay} pointerEvents="none" testID="desktop-compat-progress">
      <View style={styles.card}>
        <Text style={styles.title}>جارٍ تجهيز التشغيل</Text>
        <Text style={styles.detail}>
          {preparing.label}
          {preparing.percent != null ? ` ${Math.round(preparing.percent)}%` : ''}
        </Text>
        {preparing.percent != null && (
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.max(0, Math.min(100, preparing.percent))}%`,
                },
              ]}
            />
          </View>
        )}
      </View>
    </View>
  ) : null;

  return (
    <View style={[styles.container, props.style]} pointerEvents="none">
      {createElement('video', {
        ref: elementRef,
        'data-testid': 'desktop-hls-video',
        style: videoStyle,
        playsInline: true,
        preload: 'auto',
        controls: false,
        onLoadedMetadata: () => {
          const element = elementRef.current;
          if (!element) return;
          const duration = Number.isFinite(element.duration)
            ? element.duration
            : 0;
          propsRef.current.onLoad?.({
            currentTime: element.currentTime,
            duration,
            naturalSize: {
              width: element.videoWidth,
              height: element.videoHeight,
              orientation:
                element.videoWidth >= element.videoHeight
                  ? 'landscape'
                  : 'portrait',
            },
            videoTracks: [],
            textTracks: [],
            audioTracks: toNativeAudioTracks(hlsAudioTracksRef.current),
          } as never);
        },
        onTimeUpdate: () => {
          const element = elementRef.current;
          if (!element) return;
          const buffered = element.buffered.length
            ? element.buffered.end(element.buffered.length - 1)
            : 0;
          propsRef.current.onProgress?.({
            currentTime: element.currentTime,
            playableDuration: buffered,
            seekableDuration: buffered,
          } as never);
        },
        onEnded: () => propsRef.current.onEnd?.(),
        onWaiting: () => propsRef.current.onBuffer?.({ isBuffering: true }),
        onPlaying: () => propsRef.current.onBuffer?.({ isBuffering: false }),
        onCanPlay: () => propsRef.current.onBuffer?.({ isBuffering: false }),
        onError: handleElementError,
      })}
      {overlay}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  card: {
    minWidth: 260,
    maxWidth: 420,
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(20, 16, 12, 0.92)',
    alignItems: 'center',
  },
  title: {
    color: '#f5e9dc',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  detail: {
    color: '#c9b8a6',
    fontSize: 13,
    textAlign: 'center',
  },
  track: {
    marginTop: 4,
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#D32F2F',
  },
  button: {
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#D32F2F',
  },
  buttonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});

HlsVideo.displayName = 'VideoPlayer';

export default HlsVideo;
