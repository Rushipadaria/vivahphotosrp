import { useEffect, useState } from 'react';
import { Play, Youtube, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { OFFICIAL_INFO } from '../services/constants';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

interface VideoItem {
  id: number;
  title: string;
  description: string;
  youtube_url: string;
  youtube_video_id: string;
  thumbnail_url: string;
  category: string;
}

export function VideosPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState<VideoItem | null>(null);

  useEffect(() => {
    apiRequest<VideoItem[]>('/public/videos')
      .then(setVideos)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="border-b border-beige bg-white/70 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="section-eyebrow">Cinema & Live Coverage</p>
          <h1 className="section-heading mt-2">Video Gallery</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-charcoal/70 sm:text-base">
            Watch official wedding films, event highlights, and production showcases directly from our YouTube channel.
          </p>
          <a
            href={OFFICIAL_INFO.youtube}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary mt-6"
          >
            <Youtube className="h-4 w-4 text-gold" /> Visit Official YouTube Channel
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <LoadingState message="Loading video gallery" />
        ) : videos.length === 0 ? (
          <EmptyState
            icon={<Play className="h-5 w-5" />}
            title="No Videos Published Yet"
            description="Official YouTube video links added from the Admin Dashboard will appear here as responsive embedded players."
          />
        ) : (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <div
                key={video.id}
                className="group overflow-hidden rounded-sm border border-beige bg-white shadow-card transition hover:shadow-soft"
              >
                <button
                  type="button"
                  onClick={() => setPlaying(video)}
                  className="relative block aspect-video w-full overflow-hidden bg-dark"
                >
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-dark/30 transition group-hover:bg-dark/20">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ivory/95 text-dark shadow-lg transition group-hover:scale-105">
                      <Play className="h-6 w-6 ml-0.5" />
                    </span>
                  </div>
                </button>
                <div className="p-5">
                  {video.category && (
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-gold">
                      {video.category}
                    </p>
                  )}
                  <h2 className="mt-1 font-serif text-2xl font-medium text-dark">{video.title}</h2>
                  {video.description && (
                    <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{video.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Embedded YouTube Player Modal */}
      {playing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/95 p-4"
          onClick={() => setPlaying(null)}
        >
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between text-ivory">
              <h3 className="font-serif text-2xl">{playing.title}</h3>
              <button
                type="button"
                onClick={() => setPlaying(null)}
                className="text-ivory/80 hover:text-gold"
                aria-label="Close video"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-sm bg-black shadow-2xl">
              <iframe
                src={`https://www.youtube.com/embed/${playing.youtube_video_id}?autoplay=1&rel=0`}
                title={playing.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            {playing.description && (
              <p className="mt-3 text-sm text-ivory/75">{playing.description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
