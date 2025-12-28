
import { YouTubeVideo, SearchFilters } from '../types';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

export class YouTubeService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private parseISO8601Duration(duration: string): number {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');
    return hours * 3600 + minutes * 60 + seconds;
  }

  async searchVideos(keyword: string, filters: SearchFilters): Promise<YouTubeVideo[]> {
    if (!this.apiKey) throw new Error('YouTube API Key가 설정되지 않았습니다.');

    const searchParams: any = {
      part: 'snippet',
      q: keyword,
      type: filters.searchType,
      maxResults: '40',
      order: filters.order,
      key: this.apiKey,
      regionCode: filters.regionCode,
    };

    if (filters.publishedAfter) {
      searchParams.publishedAfter = filters.publishedAfter;
    }

    const searchRes = await fetch(`${BASE_URL}/search?${new URLSearchParams(searchParams).toString()}`);
    const searchData = await searchRes.json();
    if (searchData.error) throw new Error(searchData.error.message);

    const items = searchData.items || [];
    const videoIds = items.filter((i: any) => i.id.kind === 'youtube#video').map((i: any) => i.id.videoId).join(',');
    const channelIds = items.filter((i: any) => i.id.kind === 'youtube#channel').map((i: any) => i.id.channelId).join(',');

    const [vRes, cRes] = await Promise.all([
      videoIds ? fetch(`${BASE_URL}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${this.apiKey}`).then(r => r.json()) : { items: [] },
      channelIds ? fetch(`${BASE_URL}/channels?part=snippet,statistics&id=${channelIds}&key=${this.apiKey}`).then(r => r.json()) : { items: [] }
    ]);

    const vChannelIds = vRes.items.map((v: any) => v.snippet.channelId).join(',');
    const extraChRes = vChannelIds ? await fetch(`${BASE_URL}/channels?part=snippet,statistics&id=${vChannelIds}&key=${this.apiKey}`).then(r => r.json()) : { items: [] };

    const chMap = new Map([...(cRes.items || []), ...(extraChRes.items || [])].map((c: any) => [c.id, c]));

    const results: YouTubeVideo[] = [];
    vRes.items.forEach((v: any) => {
      const ch = chMap.get(v.snippet.channelId);
      results.push({
        id: v.id,
        title: v.snippet.title,
        description: v.snippet.description,
        thumbnail: v.snippet.thumbnails.medium?.url,
        channelId: v.snippet.channelId,
        channelTitle: v.snippet.channelTitle,
        publishedAt: v.snippet.publishedAt,
        channelOpenedAt: ch?.snippet?.publishedAt,
        viewCount: v.statistics.viewCount,
        subscriberCount: ch?.statistics?.subscriberCount,
        isShorts: this.parseISO8601Duration(v.contentDetails.duration) <= 60,
        type: 'video'
      });
    });

    cRes.items.forEach((c: any) => {
      results.push({
        id: c.id,
        title: c.snippet.title,
        description: c.snippet.description,
        thumbnail: c.snippet.thumbnails.medium?.url,
        channelId: c.id,
        channelTitle: c.snippet.title,
        publishedAt: c.snippet.publishedAt,
        channelOpenedAt: c.snippet.publishedAt,
        subscriberCount: c.statistics.subscriberCount,
        viewCount: c.statistics.viewCount,
        type: 'channel'
      });
    });

    return results;
  }
}
