import { Pause, Play, SkipForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getTrackSrc, MUSIC_TRACKS } from "../content/music";

export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Playback intent survives track changes. The `pause` event fires at the
  // end of a track, so `playing` alone would stop playback on auto-advance.
  const wantPlay = useRef(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const track = MUSIC_TRACKS[trackIndex];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.35;
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    audio.src = getTrackSrc(track);
    audio.load();
    if (wantPlay.current) {
      void audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          wantPlay.current = false;
          setPlaying(false);
        });
    }
  }, [trackIndex, track]);

  if (!track) return null;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      wantPlay.current = false;
      audio.pause();
      setPlaying(false);
      return;
    }
    wantPlay.current = true;
    void audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        wantPlay.current = false;
        setPlaying(false);
      });
  };

  const next = () => {
    setTrackIndex((index) => (index + 1) % MUSIC_TRACKS.length);
  };

  return (
    <div
      className={`music-player${playing ? " is-playing" : ""}`}
      title={`${track.title} — ${track.artist}${track.license ? ` (${track.license})` : ""}`}
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onEnded={next}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        className="music-button"
        onClick={toggle}
        aria-label={playing ? "Pause music" : "Play music"}
        aria-pressed={playing}
      >
        {playing ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
      </button>
      <button className="music-button" onClick={next} aria-label="Next song">
        <SkipForward size={12} fill="currentColor" />
      </button>
      <span className="music-title">{track.title}</span>
      <span className={`equalizer${playing ? " is-playing" : ""}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
