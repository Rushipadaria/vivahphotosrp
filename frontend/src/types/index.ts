export type UserRole = 'admin' | 'client';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string | null;
  clientId?: string | null;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription?: string | null;
  iconName?: string | null;
  category?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  location?: string | null;
  isFeatured: boolean;
  isApproved?: boolean;
  displayOrder: number;
  imageUrl: string;
  thumbnailUrl: string;
}

export interface YouTubeVideoItem {
  id: string;
  youtubeUrl: string;
  videoId: string;
  title: string;
  description?: string | null;
  category?: string | null;
  isFeatured: boolean;
  isPublished?: boolean;
  displayOrder: number;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  eventType?: string | null;
  location?: string | null;
  quote: string;
  rating?: number | null;
  isPublished?: boolean;
  displayOrder: number;
}

export interface AlbumSummary {
  id: string;
  clientId: string;
  clientName?: string;
  bookingCode?: string | null;
  title: string;
  description?: string | null;
  hasCover: boolean;
  allowDownloads: boolean;
  allowSelection: boolean;
  selectionStatus: 'open' | 'submitted' | 'reopened';
  selectionSubmittedAt?: string | null;
  isPublished: boolean;
  photoCount: number;
  videoCount: number;
  selectedCount: number;
  rejectedCount?: number;
  createdAt: string;
}

export interface MediaFileItem {
  id: string;
  albumId: string;
  mediaType: 'photo' | 'video';
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  width?: number | null;
  height?: number | null;
  description?: string | null;
  selectionStatus: 'pending' | 'selected' | 'rejected';
  selectionComment?: string | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}
