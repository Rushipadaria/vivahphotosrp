import { useEffect, useState } from 'react';
import { Download, Film } from 'lucide-react';
import { apiRequest, downloadWithAuth, resolveMediaUrl } from '../services/api';
import { formatFileSize } from '../services/constants';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function ClientVideos() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<any[]>('/client/videos')
      .then(setVideos)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your videos" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">My Event Videos</h2>
        <p className="text-sm text-charcoal/65">Stream private videos shared by Vivah Photos Bharuch. Downloads appear when enabled by the studio.</p>
      </div>

      {videos.length === 0 ? (
        <EmptyState
          icon={<Film className="h-5 w-5" />}
          title="No Videos Shared Yet"
          description="Your event films and video deliverables will appear here once published."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {videos.map((v) => (
            <div key={v.id} className="card-elegant overflow-hidden">
              <video
                controls
                preload="metadata"
                className="aspect-video w-full bg-black"
                src={resolveMediaUrl(v.stream_url, true)}
              />
              <div className="flex items-center justify-between p-4 gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-gold">{v.album_title}</p>
                  <p className="truncate font-medium text-sm text-dark">{v.original_filename}</p>
                  <p className="text-xs text-charcoal/55">{formatFileSize(v.file_size_bytes)}</p>
                </div>
                {v.allow_downloads && (
                  <button
                    type="button"
                    onClick={() => downloadWithAuth(`/client/media/${v.id}/download`, v.original_filename)}
                    className="btn-secondary !px-3 !py-2"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
