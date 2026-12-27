"use client";

import Hls from "hls.js";
import {
  ArrowLeft,
  Captions,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import type { Episode, Show } from "@/types/show";

type EpisodeWithNumber = Episode & { number?: number };

function getEpisodeNum(ep: EpisodeWithNumber | undefined, fallback = 1): number {
  return ep?.episodeNumber ?? ep?.number ?? fallback;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const time = `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  return hours > 0 ? `${hours}:${time}` : time;
}

function getOrCreateSessionId(): string {
  try {
    let sessionId = localStorage.getItem("streamo:viewer-id");
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem("streamo:viewer-id", sessionId);
    }
    return sessionId;
  } catch {
    return `anon-${Date.now()}`;
  }
}

interface VideoPlayerProps {
  show: Show;
  initialSeason: number;
  initialEpisode: number;
}

export default function VideoPlayer({ show, initialSeason, initialEpisode }: VideoPlayerProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const theaterRef = useRef<HTMLDivElement>(null);
  const [seasonNumber, setSeasonNumber] = useState(initialSeason);
  const [episodeNumber, setEpisodeNumber] = useState(initialEpisode);
  const [serverIndex, setServerIndex] = useState(0);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitleIndex, setSubtitleIndex] = useState(-1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoPlayNext, setAutoPlayNext] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("streamo:auto-next") !== "off";
  });
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const lastProgressSave = useRef(0);
  const episodeStarted = useRef(false);
  const episodeCompleted = useRef(false);
  const viewCountedForEpisode = useRef(false);
  const watchedSeconds = useRef(0);
  const previousPlaybackTime = useRef<number | null>(null);
  const controlsHideTimer = useRef<number | null>(null);
  const autoAdvanceTriggered = useRef(false);

  const season = show.seasons.find((item) => item.seasonNumber === seasonNumber) ?? show.seasons[0];
  const episode = (
    season?.episodes.find((item) => getEpisodeNum(item as EpisodeWithNumber) === episodeNumber) ??
    season?.episodes[0]
  ) as EpisodeWithNumber | undefined;
  const currentEpNum = getEpisodeNum(episode, episodeNumber);
  const stream = episode?.streams[serverIndex] ?? episode?.streams[0];
  const streamType = stream?.type as string | undefined;
  const isIframe = streamType === "iframe" || streamType === "embed";

  const totalEpisodesInShow = show.seasons.reduce(
    (sum, s) => sum + (s.episodes?.length ?? 0),
    0,
  );
  const isMovieMode = show.type === "movie" || totalEpisodesInShow <= 1;

  const episodes: Array<{ seasonNumber: number; episode: EpisodeWithNumber }> = show.seasons.flatMap((item) =>
    item.episodes.map((itemEpisode) => ({
      seasonNumber: item.seasonNumber,
      episode: itemEpisode as EpisodeWithNumber,
    })),
  );
  const currentIndex = episodes.findIndex(
    (item) => item.seasonNumber === seasonNumber && getEpisodeNum(item.episode) === currentEpNum,
  );
  const nextEpisode = episodes[currentIndex + 1];
  const progressKey = `streamo:progress:${show.slug}:${seasonNumber}:${currentEpNum}`;
  const watchedSecondsKey = `${progressKey}:played`;
  const episodeKey = `s${seasonNumber}e${currentEpNum}`;
  const subtitles =
    episode?.subtitles?.flatMap((track, sourceIndex) =>
      typeof track.url === "string" && track.url.trim().length > 0
        ? [{ ...track, sourceIndex }]
        : [],
    ) ?? [];

  const sendAnalyticsPing = (countView: boolean) => {
    try {
      const sessionId = getOrCreateSessionId();
      void fetch("/api/analytics/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: show.slug,
          title: show.title,
          type: show.type,
          sessionId,
          countView,
        }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      return;
    }
  };

  useEffect(() => {
    viewCountedForEpisode.current = false;
  }, [show.slug, seasonNumber, currentEpNum]);

  useEffect(() => {
    if (!isIframe || !stream?.url?.trim()) return;

    if (!viewCountedForEpisode.current) {
      viewCountedForEpisode.current = true;
      sendAnalyticsPing(true);
    } else {
      sendAnalyticsPing(false);
    }

    const heartbeat = window.setInterval(() => {
      sendAnalyticsPing(false);
    }, 30000);

    return () => window.clearInterval(heartbeat);
  }, [isIframe, stream?.url, show.slug, show.title, show.type, seasonNumber, currentEpNum]);

  useEffect(() => {
    if (isIframe || !isPlaying) return;

    const heartbeat = window.setInterval(() => {
      sendAnalyticsPing(false);
    }, 30000);

    return () => window.clearInterval(heartbeat);
  }, [isIframe, isPlaying, show.slug, show.title, show.type]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    lastProgressSave.current = 0;
    episodeStarted.current = false;
    episodeCompleted.current = false;
    previousPlaybackTime.current = null;
    const savedWatchedSeconds = Number(localStorage.getItem(watchedSecondsKey));
    watchedSeconds.current = Number.isFinite(savedWatchedSeconds) ? savedWatchedSeconds : 0;

    const restorePrompt = () => {
      const savedTime = Number(localStorage.getItem(progressKey));
      if (Number.isFinite(savedTime) && savedTime > 30 && savedTime < video.duration - 30) {
        setResumeAt(savedTime);
      }
    };

    video.addEventListener("loadedmetadata", restorePrompt);
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) restorePrompt();
    return () => video.removeEventListener("loadedmetadata", restorePrompt);
  }, [progressKey, stream, watchedSecondsKey]);

  useEffect(() => {
    Array.from(videoRef.current?.textTracks ?? []).forEach((track, index) => {
      track.mode = index === subtitleIndex ? "showing" : "disabled";
    });
  }, [episode, subtitleIndex]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName))) return;
      const video = videoRef.current;
      if (!video) return;
      setControlsVisible(true);
      if (controlsHideTimer.current !== null) window.clearTimeout(controlsHideTimer.current);
      controlsHideTimer.current = video.paused
        ? null
        : window.setTimeout(() => setControlsVisible(false), 2400);

      if (event.code === "Space" || event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (video.paused) void video.play();
        else video.pause();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        video.currentTime = Math.max(
          0,
          Math.min(video.duration || Infinity, video.currentTime + (event.key === "ArrowRight" ? 10 : -10)),
        );
      } else if (event.key.toLowerCase() === "m") {
        video.muted = !video.muted;
        setIsMuted(video.muted);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => () => {
    if (controlsHideTimer.current !== null) window.clearTimeout(controlsHideTimer.current);
  }, []);

  useEffect(() => {
    if (!stream) {
      queueMicrotask(() => setStreamError("No stream is configured for this episode."));
      return;
    }
    if (isIframe) {
      queueMicrotask(() => setStreamError(null));
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | undefined;
    if (stream.type === "hls") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = stream.url;
        video.load();
      } else if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            queueMicrotask(() => setStreamError("The HLS stream could not be loaded. Check the URL and try another server."));
          }
        });
        hls.loadSource(stream.url);
        hls.attachMedia(video);
      } else {
        queueMicrotask(() => setStreamError("HLS playback is not supported by this browser."));
      }
    } else {
      video.src = stream.url;
      video.load();
    }

    return () => {
      hls?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [isIframe, stream]);

  useEffect(() => {
    if (nextCountdown === null) return;
    const countdownTimer = window.setTimeout(() => {
      if (nextCountdown <= 1) {
        if (nextEpisode) {
          const nextSeason = nextEpisode.seasonNumber;
          const nextEpNum = getEpisodeNum(nextEpisode.episode);
          setSeasonNumber(nextSeason);
          setEpisodeNumber(nextEpNum);
          setServerIndex(0);
          setStreamError(null);
          setSubtitleIndex(-1);
          setCurrentTime(0);
          setResumeAt(null);
          router.replace(`/watch/${show.slug}?season=${nextSeason}&episode=${nextEpNum}`, { scroll: false });
        }
        setNextCountdown(null);
      } else {
        setNextCountdown(nextCountdown - 1);
      }
    }, 1000);
    return () => window.clearTimeout(countdownTimer);
  }, [nextCountdown, nextEpisode, router, show.slug]);

  const selectEpisode = (nextSeason: number, nextEpNum: number) => {
    autoAdvanceTriggered.current = false;
    setNextCountdown(null);
    setSeasonNumber(nextSeason);
    setEpisodeNumber(nextEpNum);
    setServerIndex(0);
    setStreamError(null);
    setSubtitleIndex(-1);
    setCurrentTime(0);
    setResumeAt(null);
    router.replace(`/watch/${show.slug}?season=${nextSeason}&episode=${nextEpNum}`, { scroll: false });
  };

  const handleMediaError = (event: SyntheticEvent<HTMLVideoElement>) => {
    const mediaError = event.currentTarget.error;
    const errorCode = mediaError?.code ?? 0;
    console.error(`[VideoPlayer] Media error code ${errorCode}: ${mediaError?.message ?? "Unknown media error"}`);

    const messages: Record<number, string> = {
      1: "Video playback was interrupted.",
      2: "A network error stopped the video. Check the URL and CORS settings.",
      3: "The browser could not decode this video format.",
      4: "This video URL or format is not supported. Check the MP4 URL, server response, and CORS settings.",
    };
    setStreamError(messages[errorCode] ?? "The video could not be loaded. Check the URL and format.");
  };

  const saveProgress = (video: HTMLVideoElement) => {
    const now = Date.now();
    if (now - lastProgressSave.current < 5000) return;
    lastProgressSave.current = now;
    if (video.currentTime > 5 && !video.ended) localStorage.setItem(progressKey, String(video.currentTime));
    if (watchedSeconds.current > 0) localStorage.setItem(watchedSecondsKey, String(watchedSeconds.current));
  };

  const sendEngagementEvent = (event: "started" | "completed") => {
    try {
      const viewerId = getOrCreateSessionId();

      void fetch("/api/engagement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: show.slug, viewerId, episodeKey, event }),
        keepalive: event === "completed",
      }).catch(() => undefined);
    } catch {
      return;
    }
  };

  const revealPlayerControls = () => {
    setControlsVisible(true);
    if (controlsHideTimer.current !== null) window.clearTimeout(controlsHideTimer.current);
    const video = videoRef.current;
    controlsHideTimer.current =
      video && !video.paused ? window.setTimeout(() => setControlsVisible(false), 2400) : null;
  };

  const handlePlaybackStart = () => {
    setIsPlaying(true);
    setControlsVisible(false);
    if (controlsHideTimer.current !== null) window.clearTimeout(controlsHideTimer.current);
    controlsHideTimer.current = null;
    previousPlaybackTime.current = videoRef.current?.currentTime ?? null;
    if (!episodeStarted.current) {
      episodeStarted.current = true;
      sendEngagementEvent("started");
    }
    if (!viewCountedForEpisode.current) {
      viewCountedForEpisode.current = true;
      sendAnalyticsPing(true);
    } else {
      sendAnalyticsPing(false);
    }
  };

  const markEpisodeLiked = () => {
    if (episodeCompleted.current) return;
    episodeCompleted.current = true;
    localStorage.removeItem(watchedSecondsKey);
    sendEngagementEvent("completed");
  };

  const handleTimeUpdate = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    setCurrentTime(video.currentTime);
    if (video.paused || video.seeking) {
      previousPlaybackTime.current = null;
    } else {
      const previousTime = previousPlaybackTime.current;
      if (previousTime !== null) {
        const elapsed = video.currentTime - previousTime;
        if (elapsed > 0 && elapsed <= 5) watchedSeconds.current += elapsed;
      }
      previousPlaybackTime.current = video.currentTime;
    }
    if (video.duration > 0 && watchedSeconds.current >= video.duration * 0.9) markEpisodeLiked();
    if (
      nextEpisode &&
      autoPlayNext &&
      video.duration > 0 &&
      video.duration - video.currentTime <= 1 &&
      !autoAdvanceTriggered.current
    ) {
      autoAdvanceTriggered.current = true;
      setNextCountdown(5);
    }
    saveProgress(video);
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const seekBy = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
    setCurrentTime(video.currentTime);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const resumePlayback = () => {
    const video = videoRef.current;
    if (!video || resumeAt === null) return;
    video.currentTime = resumeAt;
    setResumeAt(null);
    void video.play();
  };

  const startFromBeginning = () => {
    localStorage.removeItem(progressKey);
    localStorage.removeItem(watchedSecondsKey);
    watchedSeconds.current = 0;
    previousPlaybackTime.current = null;
    setResumeAt(null);
    if (videoRef.current) videoRef.current.currentTime = 0;
  };

  const handleEpisodeEnded = (event: SyntheticEvent<HTMLVideoElement>) => {
    localStorage.removeItem(progressKey);
    localStorage.removeItem(watchedSecondsKey);
    if (watchedSeconds.current >= event.currentTarget.duration * 0.9) markEpisodeLiked();
    if (nextEpisode && autoPlayNext && !autoAdvanceTriggered.current) {
      autoAdvanceTriggered.current = true;
      setNextCountdown(5);
    }
  };

  useEffect(() => {
    const fullscreenDocument = document as Document & { webkitFullscreenElement?: Element | null };
    const updateFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement || fullscreenDocument.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    document.addEventListener("webkitfullscreenchange", updateFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", updateFullscreen);
      document.removeEventListener("webkitfullscreenchange", updateFullscreen);
    };
  }, []);

  const toggleFullscreen = async () => {
    const theater = theaterRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void }) | null;
    const fullscreenDocument = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      webkitFullscreenElement?: Element | null;
    };

    try {
      if (document.fullscreenElement || fullscreenDocument.webkitFullscreenElement) {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await fullscreenDocument.webkitExitFullscreen?.();
      } else if (theater?.requestFullscreen) {
        await theater.requestFullscreen();
      } else {
        await theater?.webkitRequestFullscreen?.();
      }
    } catch (error) {
      console.error("[VideoPlayer] Fullscreen request failed:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenShortcut = (event: KeyboardEvent) => {
      if (event.code !== "KeyF" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName))) return;

      event.preventDefault();
      event.stopPropagation();

      const fullscreenDocument = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => void;
      };
      const theater = theaterRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
      const targetToFullscreen = theater ?? videoRef.current;

      if (document.fullscreenElement || fullscreenDocument.webkitFullscreenElement) {
        if (document.exitFullscreen) void document.exitFullscreen();
        else void fullscreenDocument.webkitExitFullscreen?.();
        return;
      }

      if (targetToFullscreen?.requestFullscreen) {
        void targetToFullscreen
          .requestFullscreen({ navigationUI: "hide" })
          .catch((error) => console.error("[VideoPlayer] Fullscreen failed:", error));
      } else if (targetToFullscreen && "webkitRequestFullscreen" in targetToFullscreen) {
        (targetToFullscreen as HTMLDivElement & { webkitRequestFullscreen: () => void }).webkitRequestFullscreen();
      }
    };

    window.addEventListener("keydown", handleFullscreenShortcut, true);
    return () => window.removeEventListener("keydown", handleFullscreenShortcut, true);
  }, []);

  return (
    <main className="watch-page">
      <header className="watch-header">
        <Link className="watch-back" href="/">
          <ArrowLeft size={18} />
          <span>Back to browse</span>
        </Link>
        <div className="watch-brand">
          <span>THE MOVIES</span>
          <b>CLUB</b>
        </div>
        <div className="watch-now">
          <span className="pulse-dot" /> NOW PLAYING
        </div>
      </header>

      <div className="watch-subbar">
        <Link className="watch-inline-back" href="/">
          <ArrowLeft size={16} />
          <span>
            {show.title} [{show.language}]
          </span>
        </Link>
      </div>

      <div className={`watch-layout ${isMovieMode ? "is-movie-layout" : "has-episode-grid"}`}>
        <section className="watch-main">
          <div
            className={`theater ${isPlaying ? "is-playing" : "is-paused"} ${controlsVisible ? "controls-visible" : ""}`}
            onFocusCapture={revealPlayerControls}
            onPointerDown={revealPlayerControls}
            onPointerMove={revealPlayerControls}
            ref={theaterRef}
          >
            {isIframe && stream?.url?.trim() ? (
              <>
                <iframe
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                  referrerPolicy="origin"
                  src={stream.url.trim()}
                  style={{ width: "100%", height: "100%", border: 0, display: "block" }}
                  title={`${show.title}, episode ${currentEpNum}`}
                />
                {episode?.streams && episode.streams.length > 1 && (
                  <div
                    style={{
                      position: "absolute",
                      top: 12,
                      right: 12,
                      zIndex: 20,
                    }}
                  >
                    <label className="player-setting">
                      <span className="visually-hidden">Stream source</span>
                      <select
                        aria-label="Stream source"
                        onChange={(event) => {
                          setStreamError(null);
                          setResumeAt(null);
                          setCurrentTime(0);
                          setServerIndex(Number(event.target.value));
                        }}
                        title="Stream source"
                        value={serverIndex}
                      >
                        {episode.streams.map((item, index) => (
                          <option key={`${item.serverName}-${index}`} value={index}>
                            {item.serverName}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </>
            ) : (
              <>
                <video
                  aria-label={`${show.title}, episode ${currentEpNum}`}
                  playsInline
                  preload="metadata"
                  onClick={togglePlayback}
                  onCanPlay={() => setStreamError(null)}
                  onEnded={handleEpisodeEnded}
                  onError={handleMediaError}
                  onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                  onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                  onPlay={handlePlaybackStart}
                  onPause={() => {
                    setIsPlaying(false);
                    setControlsVisible(true);
                    if (controlsHideTimer.current !== null) window.clearTimeout(controlsHideTimer.current);
                    controlsHideTimer.current = null;
                    previousPlaybackTime.current = null;
                  }}
                  onSeeking={() => {
                    previousPlaybackTime.current = null;
                  }}
                  poster={show.bannerImage}
                  ref={videoRef}
                  onTimeUpdate={handleTimeUpdate}
                >
                  {stream?.type === "mp4" && Boolean(stream?.url?.trim()) && (
                    <source src={stream.url.trim()} type="video/mp4" />
                  )}
                  {subtitles.map((track) => (
                    <track
                      key={`${track.language}-${track.sourceIndex}`}
                      kind="subtitles"
                      label={track.label}
                      src={`/api/subtitles?slug=${encodeURIComponent(show.slug)}&season=${seasonNumber}&episode=${currentEpNum}&track=${track.sourceIndex}`}
                      srcLang={track.language}
                    />
                  ))}
                </video>
                {streamError && (
                  <div className="video-error" role="alert">
                    {streamError}
                  </div>
                )}
                {!isPlaying && !streamError && (
                  <button aria-label="Play" className="center-play" onClick={togglePlayback} type="button">
                    <Play fill="currentColor" size={28} />
                  </button>
                )}
                {episode?.introStart !== undefined &&
                  episode.introEnd !== undefined &&
                  currentTime >= episode.introStart &&
                  currentTime < episode.introEnd && (
                    <button
                      className="skip-intro"
                      onClick={() => {
                        if (videoRef.current) videoRef.current.currentTime = episode.introEnd!;
                      }}
                      type="button"
                    >
                      Skip intro
                    </button>
                  )}
                {resumeAt !== null && (
                  <div className="video-resume" role="group" aria-label="Resume playback">
                    <span>
                      Continue from {Math.floor(resumeAt / 60)}:{String(Math.floor(resumeAt % 60)).padStart(2, "0")}
                    </span>
                    <button onClick={resumePlayback} type="button">
                      Resume
                    </button>
                    <button onClick={startFromBeginning} type="button">
                      Start over
                    </button>
                  </div>
                )}
                {nextCountdown !== null && nextCountdown > 0 && (
                  <div className="next-countdown" role="alert" aria-live="assertive">
                    <span>Next in {nextCountdown}s</span>
                    <button
                      onClick={() => {
                        if (nextEpisode) {
                          selectEpisode(nextEpisode.seasonNumber, getEpisodeNum(nextEpisode.episode));
                        }
                        setNextCountdown(null);
                      }}
                      type="button"
                    >
                      Play now
                    </button>
                    <button className="secondary" onClick={() => setNextCountdown(null)} type="button">
                      Cancel
                    </button>
                  </div>
                )}
                <div className="theater-topline">
                  <Link aria-label="Back to browse" className="player-back" href="/">
                    <ArrowLeft size={22} />
                  </Link>
                  <div className="player-context">
                    <strong>{show.title}</strong>
                    <span>
                      {isMovieMode
                        ? `${show.language} · ${show.year}`
                        : `${season?.title} · Episode ${String(currentEpNum).padStart(2, "0")}: ${episode?.title}`}
                    </span>
                  </div>
                </div>
                <div className="player-controls">
                  <input
                    aria-label="Seek"
                    className="seek-range"
                    disabled={!duration}
                    max={duration || 0}
                    min={0}
                    onChange={(event) => {
                      const nextTime = Number(event.target.value);
                      if (videoRef.current) videoRef.current.currentTime = nextTime;
                      setCurrentTime(nextTime);
                    }}
                    style={{
                      background: `linear-gradient(to right, var(--red) ${duration ? (currentTime / duration) * 100 : 0}%, rgba(255,255,255,.35) ${duration ? (currentTime / duration) * 100 : 0}%)`,
                    }}
                    type="range"
                    value={Math.min(currentTime, duration || 0)}
                  />
                  <div className="controls-line">
                    <div className="controls-group">
                      <button
                        aria-label={isPlaying ? "Pause" : "Play"}
                        className="player-icon-button"
                        onClick={togglePlayback}
                        title={isPlaying ? "Pause" : "Play"}
                        type="button"
                      >
                        {isPlaying ? <Pause fill="currentColor" size={22} /> : <Play fill="currentColor" size={22} />}
                      </button>
                      <button
                        aria-label="Back 10 seconds"
                        className="player-icon-button seek-button"
                        onClick={() => seekBy(-10)}
                        title="Back 10 seconds"
                        type="button"
                      >
                        <RotateCcw size={19} />
                        <small>10</small>
                      </button>
                      <button
                        aria-label="Forward 10 seconds"
                        className="player-icon-button seek-button"
                        onClick={() => seekBy(10)}
                        title="Forward 10 seconds"
                        type="button"
                      >
                        <RotateCw size={19} />
                        <small>10</small>
                      </button>
                      <div className="volume-control">
                        <button
                          aria-label={isMuted ? "Unmute" : "Mute"}
                          className="player-icon-button"
                          onClick={toggleMute}
                          title={isMuted ? "Unmute" : "Mute"}
                          type="button"
                        >
                          {isMuted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
                        </button>
                        <input
                          aria-label="Volume"
                          max={1}
                          min={0}
                          onChange={(event) => {
                            setVolume(Number(event.target.value));
                            if (Number(event.target.value) > 0) setIsMuted(false);
                          }}
                          step={0.05}
                          type="range"
                          value={isMuted ? 0 : volume}
                        />
                      </div>
                      <span className="time-readout">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>
                    <div className="controls-group controls-right">
                      {episode?.streams && episode.streams.length > 1 && (
                        <label className="player-setting">
                          <span className="visually-hidden">Stream source</span>
                          <select
                            aria-label="Stream source"
                            onChange={(event) => {
                              setStreamError(null);
                              setResumeAt(null);
                              setCurrentTime(0);
                              setServerIndex(Number(event.target.value));
                            }}
                            title="Stream source"
                            value={serverIndex}
                          >
                            {episode.streams.map((item, index) => (
                              <option key={`${item.serverName}-${index}`} value={index}>
                                {item.serverName}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label className="player-setting speed-setting">
                        <span>Speed</span>
                        <select
                          aria-label="Playback speed"
                          onChange={(event) => setPlaybackRate(Number(event.target.value))}
                          title="Playback speed"
                          value={playbackRate}
                        >
                          {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
                            <option key={rate} value={rate}>
                              {rate}x
                            </option>
                          ))}
                        </select>
                      </label>
                      {subtitles.length > 0 && (
                        <label className="player-setting caption-setting">
                          <Captions size={18} />
                          <select
                            aria-label="Subtitles"
                            onChange={(event) => setSubtitleIndex(Number(event.target.value))}
                            title="Subtitles"
                            value={subtitleIndex}
                          >
                            <option value={-1}>Off</option>
                            {subtitles.map((track, index) => (
                              <option key={`${track.language}-${index}`} value={index}>
                                {track.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <button
                        aria-label={autoPlayNext ? "Disable autoplay" : "Enable autoplay"}
                        className={`player-icon-button autoplay-button ${autoPlayNext ? "is-active" : ""}`}
                        onClick={() =>
                          setAutoPlayNext((value) => {
                            const next = !value;
                            localStorage.setItem("streamo:auto-next", next ? "on" : "off");
                            setNextCountdown(null);
                            return next;
                          })
                        }
                        title={autoPlayNext ? "Autoplay on" : "Autoplay off"}
                        type="button"
                      >
                        <span>AUTO</span>
                      </button>
                      <button
                        aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                        className="player-icon-button fullscreen-button"
                        onClick={toggleFullscreen}
                        title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                        type="button"
                      >
                        <Maximize size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {!isMovieMode && (
            <>
              <div className="watch-title-block">
                <div>
                  <span className="row-eyebrow">
                    {show.language} <i /> {show.rating}
                    {show.score ? (
                      <>
                        {" "}
                        <i /> <span style={{ color: "#fbbf24", fontWeight: 700 }}>★ {show.score}</span>
                      </>
                    ) : null}{" "}
                    <i /> HD
                  </span>
                  <h1>{show.title}</h1>
                  <p>
                    {season?.title} <i /> Episode {currentEpNum}: {episode?.title}
                  </p>
                </div>
                <span className="watch-duration">{episode?.duration}</span>
              </div>
              <p className="watch-description">{show.description}</p>
            </>
          )}
        </section>

        <aside className="episode-drawer episode-panel-box">
          <div className="panel-format-box">
            <div className="panel-format-head">
              <b>Format</b>
              <span>Switch</span>
            </div>
            <p>
              {stream?.type ? `${stream.type.toUpperCase()} Stream` : "Standard Stream"} · {show.rating}
              {show.score ? ` · ★ ${show.score}` : ""}
            </p>
          </div>

          <div className="episode-panel-meta">
            <div className="episode-panel-row">
              <span className="episode-panel-label">Resources</span>
              <span className="episode-panel-value">{stream?.serverName || "Server"}</span>
            </div>
            <div className="episode-panel-row">
              <span className="episode-panel-label">Audio</span>
              <span className="episode-panel-value">{show.language}</span>
            </div>
          </div>

          {isMovieMode ? (
            <div className="movie-resources-list">
              {episode?.streams && episode.streams.length > 0 ? (
                episode.streams.map((item, index) => {
                  const isSelected = index === serverIndex;
                  return (
                    <button
                      aria-current={isSelected ? "true" : undefined}
                      className={`movie-resource-item ${isSelected ? "is-active" : ""}`}
                      key={`${item.serverName}-${index}`}
                      onClick={() => {
                        setStreamError(null);
                        setResumeAt(null);
                        setCurrentTime(0);
                        setServerIndex(index);
                      }}
                      type="button"
                    >
                      <span className="movie-resource-title">
                        {show.title} [{show.language}]
                      </span>
                      <span className="movie-resource-badge">
                        {isSelected ? "Playing" : item.serverName}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="movie-resource-item is-active">
                  <span className="movie-resource-title">
                    {show.title} [{show.language}]
                  </span>
                  <span className="movie-resource-badge">HD</span>
                </div>
              )}

              <p className="panel-movie-desc">{show.description}</p>
            </div>
          ) : (
            <>
              <div className="drawer-heading">
                <div>
                  <span className="row-eyebrow">EPISODES</span>
                  <h2>S{String(season?.seasonNumber ?? 1).padStart(2, "0")}</h2>
                </div>
                <label className="season-select-label">
                  <span className="visually-hidden">Choose season</span>
                  <select
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      setSeasonNumber(next);
                      const first = show.seasons.find((item) => item.seasonNumber === next)?.episodes[0] as
                        | EpisodeWithNumber
                        | undefined;
                      if (first) selectEpisode(next, getEpisodeNum(first));
                    }}
                    value={seasonNumber}
                  >
                    {show.seasons.map((item) => (
                      <option key={item.seasonNumber} value={item.seasonNumber}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="episode-number-grid" role="list" aria-label="Episodes">
                {season?.episodes.map((rawItem) => {
                  const item = rawItem as EpisodeWithNumber;
                  const itemEpNum = getEpisodeNum(item);
                  const isCurrent = itemEpNum === currentEpNum;
                  return (
                    <button
                      aria-current={isCurrent ? "true" : undefined}
                      aria-label={`Episode ${itemEpNum}: ${item.title}`}
                      className={`episode-num-btn ${isCurrent ? "is-current" : ""}`}
                      key={itemEpNum}
                      onClick={() => selectEpisode(season.seasonNumber, itemEpNum)}
                      title={`Ep ${itemEpNum}: ${item.title}`}
                      type="button"
                    >
                      {isCurrent ? (
                        <span className="playing-bars">
                          <i />
                          <i />
                          <i />
                        </span>
                      ) : (
                        <span>{String(itemEpNum).padStart(2, "0")}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div className="drawer-note">
            <span>STREAMING IN</span>
            <b>{show.language}</b>
          </div>
        </aside>
      </div>
      <footer className="watch-footer">
        <span>© 2026 The Movies Club</span>
        <span>Enjoy the story.</span>
      </footer>
    </main>
  );
}