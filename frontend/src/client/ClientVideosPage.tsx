import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Video } from 'lucide-react';
import { api, downloadProtectedFile } from '../services/api';
import { AlbumSummary, MediaFileItem } from '../types';
import { LoadingState, EmptyState } from '../components/ui/Common';

export function ClientVideosPage() {
  const { data: albums = [], isLoading } = useQuery({
    queryKey: ['client-albums-for-videos'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: AlbumSummary[] }>('/albums');
      return res.data.data;
    },
  });

  const { data: videoList = [], isLoading: videosLoading } = useQuery({
    queryKey: ['client-all-videos', albums.map((a) => a.id).join(',')],
    enabled: albums.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        albums
          .filter((a) => a.videoCount > 0)
          .map(async (a) => {
            const res = await api.get<{
              success: boolean;
              data: { album: AlbumSummary; media: MediaFileItem[] };
            }>(`/albums/${a.id}`);
            return res.data.data.media
              .filter((m) => m.mediaType === 'video')
              .map((m) => ({ ...m, albumTitle: a.title, allowDownloads: a.allowDownloads }));
          })
      );
      return results.flat();
    },
  });

  if (isLoading || videosLoading) return <LoadingState label="Loading your videos..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">My Videos</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Private event videos uploaded by Vivah Photos Bharuch.
        </p>
      </div>

      {videoList.length === 0 ? (
        <EmptyState
          icon={<Video className="h-10 w-10" />}
          title="No videos available yet"
          description="When the studio uploads videos to your published albums, they will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {videoList.map((v) => (
            <div key={v.id} className="card-surface flex items-center justify-between p-5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-gold">{v.albumTitle}</p>
                <h3 className="mt-1 font-medium text-charcoal">{v.originalFilename}</h3>
                <p className="mt-0.5 text-xs text-charcoal/55">
                  {(v.fileSize / (1024 * 1024)).toFixed(1)} MB
                </p>
              </div>
              {v.allowDownloads && (
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedFile(`/media/${v.id}/download`, v.originalFilename)
                  }
                  className="btn-outline px-3 py-2 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
