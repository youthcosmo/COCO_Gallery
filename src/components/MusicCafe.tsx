"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface MusicTrack {
  filename: string;
  title: string;
  artist: string;
  sizeBytes?: number;
  url: string;
}

interface YoutubeTrack {
  id: string;
  videoId: string;
  title: string;
  artist?: string;
  watchUrl: string;
  embedUrl: string;
}

interface MusicApiPayload {
  tracks?: MusicTrack[];
  youtubeTracks?: YoutubeTrack[];
}

type RepeatMode = "all" | "one" | "off";
type AmbientPreset = "lofi" | "rain" | null;

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)}MB`;
}

export default function MusicCafe() {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [youtubeTracks, setYoutubeTracks] = useState<YoutubeTrack[]>([]);
  const [activeYoutubeId, setActiveYoutubeId] = useState<string | null>(null);
  const [shouldAutoplayYoutube, setShouldAutoplayYoutube] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("all");
  const [isShuffle, setIsShuffle] = useState<boolean>(false);

  // 폴더가 비어 있을 때도 감상 가능한 카페 앰비언트 사운드 (Web Audio API)
  const [ambientPreset, setAmbientPreset] = useState<AmbientPreset>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);

  const fetchPlaylistPayload = useCallback(async (): Promise<MusicApiPayload | null> => {
    try {
      const res = await fetch("/api/music", { cache: "no-store" });
      if (!res.ok) return null;
      return (await res.json()) as MusicApiPayload;
    } catch {
      return null;
    }
  }, []);

  const applyPlaylistPayload = useCallback((data: MusicApiPayload | null) => {
    if (!data) return;
    if (Array.isArray(data.tracks)) {
      setTracks(data.tracks);
      setCurrentIndex((prev) =>
        data.tracks && data.tracks.length > 0 ? Math.min(prev, data.tracks.length - 1) : 0
      );
    }
    if (Array.isArray(data.youtubeTracks)) {
      const nextYoutubeTracks = data.youtubeTracks;
      setYoutubeTracks(nextYoutubeTracks);
      setActiveYoutubeId((prev) => {
        if (prev && nextYoutubeTracks.some((item) => item.id === prev)) {
          return prev;
        }
        return nextYoutubeTracks[0]?.id ?? null;
      });
    }
  }, []);

  const loadPlaylist = useCallback(async () => {
    setIsLoading(true);
    const data = await fetchPlaylistPayload();
    applyPlaylistPayload(data);
    setIsLoading(false);
  }, [fetchPlaylistPayload, applyPlaylistPayload]);

  useEffect(() => {
    let cancelled = false;
    fetchPlaylistPayload().then((data) => {
      if (cancelled) return;
      applyPlaylistPayload(data);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPlaylistPayload, applyPlaylistPayload]);

  const stopAmbient = useCallback(() => {
    if (ambientTimerRef.current) {
      clearInterval(ambientTimerRef.current);
      ambientTimerRef.current = null;
    }
    if (ambientCtxRef.current) {
      ambientCtxRef.current.close().catch(() => {});
      ambientCtxRef.current = null;
    }
    ambientGainRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, [stopAmbient]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
    if (ambientGainRef.current && ambientCtxRef.current) {
      ambientGainRef.current.gain.setTargetAtTime(
        isMuted ? 0 : volume * 0.25,
        ambientCtxRef.current.currentTime,
        0.05
      );
    }
  }, [volume, isMuted]);

  const startAmbient = (preset: Exclude<AmbientPreset, null>) => {
    // 트랙 재생 중이면 일시정지
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    if (ambientPreset === preset) {
      stopAmbient();
      setAmbientPreset(null);
      return;
    }

    stopAmbient();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = isMuted ? 0 : volume * 0.25;
    master.connect(ctx.destination);

    ambientCtxRef.current = ctx;
    ambientGainRef.current = master;
    setAmbientPreset(preset);

    if (preset === "rain") {
      // 부드러운 로우패스 빗소리 생성
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.5;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 950;

      noise.connect(filter);
      filter.connect(master);
      noise.start();
    } else {
      // 따뜻한 카페 로파이 코드 아르페지오
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 349.23], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
      ];
      let step = 0;

      const playChord = () => {
        if (!ambientCtxRef.current || !ambientGainRef.current) return;
        const now = ambientCtxRef.current.currentTime;
        const notes = chords[step % chords.length];
        step++;

        notes.forEach((freq, idx) => {
          if (!ambientCtxRef.current || !ambientGainRef.current) return;
          const osc = ambientCtxRef.current.createOscillator();
          const noteGain = ambientCtxRef.current.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;

          const startAt = now + idx * 0.09;
          noteGain.gain.setValueAtTime(0.001, startAt);
          noteGain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.12);
          noteGain.gain.exponentialRampToValueAtTime(0.001, startAt + 2.6);

          osc.connect(noteGain);
          noteGain.connect(ambientGainRef.current);
          osc.start(startAt);
          osc.stop(startAt + 2.7);
        });
      };

      playChord();
      ambientTimerRef.current = setInterval(playChord, 2800);
    }
  };

  const currentTrack = tracks[currentIndex] || null;

  const playTrackAt = (index: number) => {
    if (tracks.length === 0) return;
    stopAmbient();
    setAmbientPreset(null);
    const bounded = ((index % tracks.length) + tracks.length) % tracks.length;
    setCurrentIndex(bounded);
    setCurrentTime(0);
    setTimeout(() => {
      audioRef.current?.play().then(() => setIsPlaying(true)).catch(() => {});
    }, 30);
  };

  const togglePlay = () => {
    if (!currentTrack || !audioRef.current) return;
    stopAmbient();
    setAmbientPreset(null);

    if (audioRef.current.paused) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    if (isShuffle && tracks.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * tracks.length);
      }
      playTrackAt(nextIdx);
    } else {
      playTrackAt(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }
    playTrackAt(currentIndex - 1);
  };

  const handleTrackEnded = () => {
    if (repeatMode === "one" && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }
    if (repeatMode === "off" && currentIndex >= tracks.length - 1 && !isShuffle) {
      setIsPlaying(false);
      return;
    }
    handleNext();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = Number(e.target.value);
    setCurrentTime(target);
    if (audioRef.current) {
      audioRef.current.currentTime = target;
    }
  };

  const cycleRepeatMode = () => {
    setRepeatMode((prev) => (prev === "all" ? "one" : prev === "one" ? "off" : "all"));
  };

  const activeYoutube =
    youtubeTracks.find((item) => item.id === activeYoutubeId) ?? youtubeTracks[0] ?? null;

  const selectYoutubeTrack = (track: YoutubeTrack) => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    stopAmbient();
    setAmbientPreset(null);
    setActiveYoutubeId(track.id);
    setShouldAutoplayYoutube(true);
  };

  const isDiscSpinning = isPlaying || ambientPreset !== null;

  return (
    <section className="max-w-4xl mx-auto py-6 px-3 sm:py-8 sm:px-8 bg-[#F7E7EE] rounded-3xl border border-[#613F75]/20 shadow-lg animate-in fade-in zoom-in-95 duration-300 text-left space-y-6">
      {/* 숨겨진 HTML5 오디오 엘리먼트 */}
      {currentTrack && (
        <audio
          ref={audioRef}
          src={currentTrack.url}
          preload="metadata"
          onTimeUpdate={() => {
            if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
          }}
          onLoadedMetadata={() => {
            if (audioRef.current) setDuration(audioRef.current.duration || 0);
          }}
          onEnded={handleTrackEnded}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* 상단 카페 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#613F75]/15 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E5C3D1] text-[#613F75] flex items-center justify-center text-2xl shadow-inner shrink-0">
            🎵
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#613F75]">
              COCO 음악 카페
            </h2>
            <p className="text-xs sm:text-sm text-[#4E2B5C]">
              전시 작품을 감상하며 따뜻한 음악과 함께 쉬어가는 공간입니다.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadPlaylist}
          className="px-3.5 py-2 rounded-full text-xs font-bold bg-white/80 text-[#613F75] hover:bg-white border border-[#613F75]/20 shadow-xs cursor-pointer flex items-center gap-1.5"
        >
          <span>🔄</span>
          <span>곡 목록 새로고침</span>
        </button>
      </div>

      {/* 유튜브 음악 감상관 (임베드 플레이어 + 바로 연결 링크) */}
      {activeYoutube && (
        <div className="bg-white/85 rounded-3xl p-4 sm:p-6 border border-[#613F75]/15 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#613F75] text-[#E5C3D1] shrink-0">
                🎬 유튜브 뮤직
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#3D234A] truncate">
                {activeYoutube.title}
              </h3>
            </div>

            <a
              href={activeYoutube.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#613F75] hover:bg-[#7A5491] text-[#E5C3D1] shadow-xs transition-colors shrink-0"
            >
              <span>▶️</span>
              <span>유튜브에서 바로 열기</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-lg border border-[#613F75]/25">
            <iframe
              key={`${activeYoutube.videoId}-${shouldAutoplayYoutube ? "play" : "idle"}`}
              src={
                shouldAutoplayYoutube
                  ? `${activeYoutube.embedUrl}&autoplay=1`
                  : activeYoutube.embedUrl
              }
              title={activeYoutube.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#4E2B5C]">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-[#613F75]">바로가기 링크:</span>
              <a
                href={activeYoutube.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#613F75] underline decoration-[#613F75]/45 hover:text-[#3D234A] break-all"
              >
                {activeYoutube.watchUrl} ↗
              </a>
            </div>
            <span className="text-[11px] text-[#613F75]/75">
              {activeYoutube.artist || "영상을 재생하거나 링크를 클릭해 유튜브로 연결할 수 있습니다"}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {youtubeTracks.map((ytTrack, idx) => {
              const isSelected = ytTrack.id === activeYoutube.id;
              return (
                <div
                  key={ytTrack.id}
                  className={`w-full px-3.5 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 transition-all ${
                    isSelected
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                      : "bg-[#F7E7EE]/80 hover:bg-[#F7E7EE] text-[#3D234A]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectYoutubeTrack(ytTrack)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="text-xs font-black w-5 text-center shrink-0">
                      {isSelected ? "▶" : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">{ytTrack.title}</p>
                      <p
                        className={`text-[11px] truncate ${
                          isSelected ? "text-[#E5C3D1]/80" : "text-[#5D3A6C]"
                        }`}
                      >
                        {ytTrack.artist || "YouTube 영상 바로 재생"}
                      </p>
                    </div>
                  </button>

                  <a
                    href={ytTrack.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold transition-colors shrink-0 ${
                      isSelected
                        ? "bg-[#E5C3D1] text-[#3D234A] hover:bg-white"
                        : "bg-white text-[#613F75] hover:bg-[#E5C3D1]"
                    }`}
                  >
                    <span>🔗 바로 연결</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 메인 턴테이블 & 플레이어 카드 */}
      <div className="bg-gradient-to-br from-[#613F75] via-[#533366] to-[#3D234A] text-[#F7E7EE] rounded-3xl p-5 sm:p-7 shadow-xl grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
        {/* LP 레코드 비주얼 */}
        <div className="flex justify-center">
          <div
            className={`relative w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br from-neutral-900 via-neutral-800 to-black shadow-2xl border-4 border-[#E5C3D1]/30 flex items-center justify-center ${
              isDiscSpinning ? "animate-spin [animation-duration:10s]" : ""
            }`}
          >
            {/* 레코드 홈 링 */}
            <div className="absolute inset-3 rounded-full border border-white/10" />
            <div className="absolute inset-6 rounded-full border border-white/10" />
            <div className="absolute inset-9 rounded-full border border-white/10" />
            {/* 중앙 라벨 */}
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#E5C3D1] to-[#C89AB1] flex flex-col items-center justify-center text-[#3D234A] shadow-inner">
              <span className="text-[10px] font-black tracking-widest">COCO</span>
              <span className="text-[8px] font-bold opacity-80">CAFE</span>
              <span className="mt-0.5 w-2.5 h-2.5 rounded-full bg-[#3D234A]" />
            </div>
          </div>
        </div>

        {/* 트랙 정보 & 컨트롤 */}
        <div className="space-y-4 min-w-0">
          <div>
            <span className="inline-block text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full bg-white/15 text-[#E5C3D1] mb-1.5">
              {ambientPreset === "lofi"
                ? "Ambient Mood · 카페 피아노"
                : ambientPreset === "rain"
                ? "Ambient Mood · 창밖 빗소리"
                : currentTrack
                ? isPlaying
                  ? "Now Playing"
                  : "Ready to Play"
                : "Playlist Waiting"}
            </span>
            <h3 className="text-lg sm:text-2xl font-extrabold text-white truncate">
              {ambientPreset === "lofi"
                ? "☕ 따뜻한 로파이 피아노 선율"
                : ambientPreset === "rain"
                ? "🌧️ 비 오는 날의 카페 창가"
                : currentTrack
                ? currentTrack.title
                : activeYoutube
                ? "LP 오디오 턴테이블 대기 중"
                : "아직 등록된 음악이 없습니다"}
            </h3>
            <p className="text-xs sm:text-sm text-[#E5C3D1]/90 truncate mt-0.5">
              {ambientPreset
                ? "COCO 음악카페 기본 앰비언트 사운드"
                : currentTrack
                ? currentTrack.artist
                : activeYoutube
                ? "위 유튜브 영상을 감상하거나 아래 카페 무드 사운드를 켜보세요"
                : "COCO Gallery - 음악 카페 폴더에 음악을 넣으면 재생됩니다"}
            </p>
          </div>

          {/* 진행 바 */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={duration || 0}
              value={currentTime}
              onChange={handleSeek}
              disabled={!currentTrack}
              aria-label="재생 위치 조절"
              className="w-full accent-[#E5C3D1] cursor-pointer disabled:opacity-40"
            />
            <div className="flex justify-between text-[11px] font-semibold text-[#E5C3D1]/80 tabular-nums">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* 재생 컨트롤 & 볼륨 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsShuffle((prev) => !prev)}
                disabled={tracks.length < 2}
                title="셔플 재생"
                className={`px-2.5 py-1.5 rounded-full text-xs font-bold cursor-pointer disabled:opacity-40 ${
                  isShuffle ? "bg-[#E5C3D1] text-[#3D234A]" : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                🔀
              </button>

              <button
                type="button"
                onClick={handlePrev}
                disabled={tracks.length === 0}
                aria-label="이전 곡"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-sm cursor-pointer disabled:opacity-40"
              >
                ⏮
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={tracks.length === 0}
                aria-label={isPlaying ? "일시정지" : "재생"}
                className="w-11 h-11 rounded-full bg-[#E5C3D1] hover:bg-white text-[#3D234A] flex items-center justify-center text-base font-black shadow-lg cursor-pointer disabled:opacity-40 transition-transform active:scale-95"
              >
                {isPlaying ? "❚❚" : "▶"}
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={tracks.length === 0}
                aria-label="다음 곡"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-sm cursor-pointer disabled:opacity-40"
              >
                ⏭
              </button>

              <button
                type="button"
                onClick={cycleRepeatMode}
                disabled={tracks.length === 0}
                title={`반복 모드: ${repeatMode}`}
                className={`px-2.5 py-1.5 rounded-full text-xs font-bold cursor-pointer disabled:opacity-40 ${
                  repeatMode !== "off"
                    ? "bg-[#E5C3D1] text-[#3D234A]"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {repeatMode === "one" ? "🔂 1곡" : repeatMode === "all" ? "🔁 전체" : "➡️ 순차"}
              </button>
            </div>

            {/* 볼륨 조절 */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                className="text-sm cursor-pointer"
                aria-label={isMuted ? "음소거 해제" : "음소거"}
              >
                {isMuted || volume === 0 ? "🔇" : "🔊"}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setIsMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="음량 조절"
                className="w-20 sm:w-24 accent-[#E5C3D1] cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 카페 기본 앰비언트 무드 사운드 (음악 파일 없이도 바로 감상 가능) */}
      <div className="bg-white/75 rounded-2xl p-4 border border-[#613F75]/15 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-bold text-[#613F75]">
          ☕ 카페 기본 무드 사운드 <span className="font-normal text-[#5D3A6C]">(음악 추가 전에도 바로 감상할 수 있어요)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => startAmbient("lofi")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              ambientPreset === "lofi"
                ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                : "bg-[#E5C3D1]/70 text-[#613F75] hover:bg-[#E5C3D1]"
            }`}
          >
            {ambientPreset === "lofi" ? "⏹ 피아노 선율 끄기" : "🎹 잔잔한 카페 피아노"}
          </button>
          <button
            type="button"
            onClick={() => startAmbient("rain")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              ambientPreset === "rain"
                ? "bg-[#613F75] text-[#E5C3D1] shadow-sm"
                : "bg-[#E5C3D1]/70 text-[#613F75] hover:bg-[#E5C3D1]"
            }`}
          >
            {ambientPreset === "rain" ? "⏹ 빗소리 끄기" : "🌧️ 창밖 빗소리"}
          </button>
        </div>
      </div>

      {/* COCO Gallery - 음악 카페 폴더 플레이리스트 */}
      <div className="bg-white/80 rounded-2xl p-4 sm:p-5 border border-[#613F75]/15 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-[#613F75]">
            🎧 음악 플레이리스트 ({tracks.length}곡)
          </h3>
          <span className="text-[11px] font-medium text-[#5D3A6C]">
            폴더: <code className="bg-[#F7E7EE] px-1.5 py-0.5 rounded">COCO Gallery - 음악 카페</code>
          </span>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs font-semibold text-[#613F75]/70">
            음악 목록을 불러오는 중입니다...
          </div>
        ) : tracks.length > 0 ? (
          <div className="space-y-2">
            {tracks.map((track, idx) => {
              const isCurrent = idx === currentIndex && !ambientPreset;
              return (
                <button
                  key={track.filename}
                  type="button"
                  onClick={() => playTrackAt(idx)}
                  className={`w-full px-4 py-3 rounded-2xl text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isCurrent
                      ? "bg-[#613F75] text-[#E5C3D1] shadow-md"
                      : "bg-[#F7E7EE]/70 hover:bg-[#F7E7EE] text-[#3D234A]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-black w-5 text-center shrink-0">
                      {isCurrent && isPlaying ? "▶" : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate">{track.title}</p>
                      <p
                        className={`text-[11px] truncate ${
                          isCurrent ? "text-[#E5C3D1]/80" : "text-[#5D3A6C]"
                        }`}
                      >
                        {track.artist}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      isCurrent ? "text-[#E5C3D1]/85" : "text-[#613F75]/75"
                    }`}
                  >
                    {formatFileSize(track.sizeBytes)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-7 px-4 border-2 border-dashed border-[#613F75]/25 rounded-2xl text-center space-y-2">
            <p className="text-sm font-bold text-[#613F75]">
              📂 폴더에 직접 넣는 오디오 파일이 아직 없습니다
            </p>
            <p className="text-xs text-[#5D3A6C] leading-relaxed">
              <code className="bg-[#F7E7EE] px-1.5 py-0.5 rounded">COCO_Gallery/COCO Gallery - 음악 카페</code>{" "}
              폴더에 <strong>.mp3, .wav, .m4a, .ogg, .flac</strong> 파일을 넣거나, 같은 폴더의{" "}
              <code className="bg-[#F7E7EE] px-1.5 py-0.5 rounded">유튜브 음악 목록.txt</code>에 링크를 추가하면 자동으로 반영됩니다.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
