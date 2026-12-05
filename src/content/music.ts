export type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  /** File inside public/music. Ignored when `src` is set. */
  file?: string;
  /** Optional full URL for a remote track. */
  src?: string;
  license?: string;
  sourceUrl?: string;
};

const base = import.meta.env.BASE_URL;

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "when-time-called-me-darling",
    title: "When Time Called Me Darling",
    artist: "HoliznaCC0",
    file: "when-time-called-me-darling.mp3",
    license: "CC0 1.0",
    sourceUrl:
      "https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/when-time-called-me-darling-lofi-relaxing-chill/",
  },
  {
    id: "bubbles",
    title: "Bubbles",
    artist: "HoliznaCC0",
    file: "bubbles.mp3",
    license: "CC0 1.0",
    sourceUrl:
      "https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/bubbles-lofi-bright-relaxed/",
  },
  {
    id: "still-life",
    title: "Still Life",
    artist: "HoliznaCC0",
    file: "still-life.mp3",
    license: "CC0 1.0",
    sourceUrl:
      "https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/still-life-lofi-chill-nostalgic/",
  },
  {
    id: "calm-currents",
    title: "Calm Currents",
    artist: "HoliznaCC0",
    file: "calm-currents.mp3",
    license: "CC0 1.0",
    sourceUrl:
      "https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/calm-currents-lofi-relax-calm/",
  },
];

export function getTrackSrc(track: MusicTrack): string {
  if (track.src) return track.src;
  return `${base}music/${track.file ?? ""}`;
}
