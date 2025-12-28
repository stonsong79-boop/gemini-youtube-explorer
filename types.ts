
export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  channelOpenedAt?: string;
  duration?: string;
  viewCount?: string;
  subscriberCount?: string;
  videoCount?: string;
  isShorts?: boolean;
  type: 'video' | 'channel';
}

export interface SearchFilters {
  order: 'relevance' | 'date' | 'rating' | 'viewCount' | 'title' | 'videoCount';
  safeSearch: 'none' | 'moderate' | 'strict';
  videoDuration: 'any' | 'short' | 'medium' | 'long';
  videoDefinition: 'any' | 'high' | 'standard';
  videoCaption: 'any' | 'closedCaption' | 'none';
  videoLicense: 'any' | 'creativeCommon' | 'youtube';
  videoDimension: 'any' | '2d' | '3d';
  regionCode: string;
  relevanceLanguage: string;
  publishedAfter?: string;
  publishedBefore?: string;
  searchType: 'video' | 'channel';
}

export interface GeminiAnalysis {
  summary: string;
  recommendations: {
    videoId: string;
    reason: string;
  }[];
  trends: string[];
}
