import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Youtube } from 'lucide-react';
import { api } from '../services/api';
import { OFFICIAL_BUSINESS } from '../config/business';
import { YouTubeVideoItem } from '../types';
import { EmptyState, LoadingState } from '../components/ui/Common';

export function VideosPage() {
  const { data: videos = [], isLoading } = useQuery({
    queryKey: ['youtube-public'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: YouTubeVideoItem[] }>('/youtube');
      return res.data.data;
    },
    retry: 1,
  });

  return (
    <div>
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
              YouTube Video Gallery
            </p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Films & Live Productions</h1>
            <p className="mt-4 max-w-2xl text-base text-white/70">
              Cinematic wedding films, highlights, and production showcases from Vivah Photos
              Bharuch.
            </p>
          </div>
          <a
            href={OFFICIAL_BUSINESS.youtube}
            target="_blank"
            rel="noreferrer"
            className="btn-gold"
          >
            <Youtube className="h-4 w-4" />
            Visit YouTube Channel
          </a>
        </div>
      </section>

      <section className="py-16">
        <div className="section-container">
          {isLoading ? (
            <LoadingState label="Loading videos..." />
          ) : videos.length === 0 ? (
            <EmptyState
              icon={<Youtube className="h-10 w-10" />}
              title="No published videos yet"
              description="Videos added and published from the Admin Dashboard will appear here automatically with embedded playback."
              action={
                <a
                  href={OFFICIAL_BUSINESS.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline"
                >
                  Watch on YouTube
                </a>
              }
            />
          ) : (
            <div className="grid gap-8 md:grid-cols-2">
              {videos.map((video) => (
                <div key={video.id} className="card-surface overflow-hidden">
                  <div className="aspect-video bg-dark-charcoal">
                    <iframe
                      className="h-full w-full"
                      src={`https://www.youtube.com/embed/${video.videoId}`}
                      title={video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <div className="p-6">
                    {video.category && (
                      <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
                        {video.category}
                      </p>
                    )}
                    <h3 className="mt-1 font-serif text-xl text-charcoal">{video.title}</h3>
                    {video.description && (
                      <p className="mt-2 text-sm text-charcoal/70">{video.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
