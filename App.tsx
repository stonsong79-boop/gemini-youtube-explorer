
import React, { useState, useEffect } from 'react';
import { YouTubeVideo, GeminiAnalysis } from './types';
import { YouTubeService } from './services/youtubeService';
import { GeminiService } from './services/geminiService';

const COUNTRIES = [
  { code: 'KR', name: '대한민국' }, { code: 'US', name: '미국' }, { code: 'IN', name: '인도' }, { code: 'BR', name: '브라질' }, 
  { code: 'ID', name: '인도네시아' }, { code: 'JP', name: '일본' }, { code: 'MX', name: '멕시코' }, { code: 'RU', name: '러시아' }, 
  { code: 'TH', name: '태국' }, { code: 'VN', name: '베트남' }, { code: 'PH', name: '필리핀' }, { code: 'TR', name: '터키' }, 
  { code: 'GB', name: '영국' }, { code: 'DE', name: '독일' }, { code: 'FR', name: '프랑스' }, { code: 'CA', name: '캐나다' }, 
  { code: 'AR', name: '아르헨티나' }, { code: 'CO', name: '콜롬비아' }, { code: 'ES', name: '스페인' }, { code: 'IT', name: '이탈리아' }, 
  { code: 'SA', name: '사우디아라비아' }, { code: 'EG', name: '이집트' }, { code: 'MY', name: '말레이시아' }, { code: 'PL', name: '폴란드' }, 
  { code: 'PK', name: '파키스탄' }, { code: 'BD', name: '방글라데시' }, { code: 'NG', name: '나이지리아' }, { code: 'ZA', name: '남아공' }, 
  { code: 'UA', name: '우크라이나' }, { code: 'AU', name: '호주' }, { code: 'NL', name: '네덜란드' }, { code: 'BE', name: '벨기에' }, 
  { code: 'SE', name: '스웨덴' }, { code: 'CH', name: '스위스' }, { code: 'AT', name: '오스트리아' }, { code: 'IL', name: '이스라엘' }, 
  { code: 'AE', name: '아랍에미리트' }, { code: 'CL', name: '칠레' }, { code: 'PE', name: '페루' }, { code: 'RO', name: '루마니아' }, 
  { code: 'CZ', name: '체코' }, { code: 'GR', name: '그리스' }, { code: 'PT', name: '포르투갈' }, { code: 'HU', name: '헝가리' }, 
  { code: 'DZ', name: '알제리' }, { code: 'MA', name: '모로코' }, { code: 'IQ', name: '이라크' }, { code: 'TW', name: '대만' }, 
  { code: 'HK', name: '홍콩' }, { code: 'SG', name: '싱가포르' }
];

interface SavedSession {
  id: string;
  name: string;
  timestamp: string;
  keyword: string;
  country: string;
  mode: string;
  videos: YouTubeVideo[];
  analysis: GeminiAnalysis | null;
}

const App: React.FC = () => {
  const [keyword, setKeyword] = useState('');
  const [youtubeApiKey, setYoutubeApiKey] = useState(() => localStorage.getItem('YT_API_KEY') || '');
  const [selectedCountry, setSelectedCountry] = useState(() => localStorage.getItem('SELECTED_COUNTRY') || 'KR');
  const [searchMode, setSearchMode] = useState<'all' | 'shorts' | 'long' | 'channel'>('shorts');
  
  const [dayRange, setDayRange] = useState('0');
  const [weekRange, setWeekRange] = useState('0');
  const [monthRange, setMonthRange] = useState('0');

  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [analysis, setAnalysis] = useState<GeminiAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(() => {
    const data = localStorage.getItem('VIRAL_HUNTER_SESSIONS');
    return data ? JSON.parse(data) : [];
  });

  useEffect(() => {
    localStorage.setItem('YT_API_KEY', youtubeApiKey);
  }, [youtubeApiKey]);

  useEffect(() => {
    localStorage.setItem('SELECTED_COUNTRY', selectedCountry);
  }, [selectedCountry]);

  useEffect(() => {
    localStorage.setItem('VIRAL_HUNTER_SESSIONS', JSON.stringify(savedSessions));
  }, [savedSessions]);

  const getPublishedAfter = () => {
    const date = new Date();
    if (dayRange !== '0') date.setDate(date.getDate() - parseInt(dayRange));
    else if (weekRange !== '0') date.setDate(date.getDate() - (parseInt(weekRange) * 7));
    else if (monthRange !== '0') date.setMonth(date.getMonth() - parseInt(monthRange));
    else return undefined;
    return date.toISOString();
  };

  const handleSearch = async () => {
    if (!youtubeApiKey) {
      alert('유튜브 API 키를 하단 사이드바에 입력해 주세요.');
      return;
    }
    setLoading(true);
    setAnalysis(null);
    try {
      const ytService = new YouTubeService(youtubeApiKey);
      const publishedAfter = getPublishedAfter();
      const rawResults = await ytService.searchVideos(keyword, {
        order: 'viewCount',
        safeSearch: 'moderate',
        videoDuration: 'any',
        videoDefinition: 'any',
        videoCaption: 'any',
        videoLicense: 'any',
        videoDimension: 'any',
        regionCode: selectedCountry,
        relevanceLanguage: selectedCountry === 'KR' ? 'ko' : 'en',
        searchType: searchMode === 'channel' ? 'channel' : 'video',
        publishedAfter: publishedAfter 
      });
      let finalResults = rawResults;
      if (searchMode === 'shorts') finalResults = rawResults.filter(v => v.isShorts && v.type === 'video');
      else if (searchMode === 'long') finalResults = rawResults.filter(v => !v.isShorts && v.type === 'video');
      else if (searchMode === 'channel') finalResults = rawResults.filter(v => v.type === 'channel');
      setVideos(finalResults);
      if (finalResults.length > 0) {
        setAnalyzing(true);
        const gemini = new GeminiService();
        const report = await gemini.analyzeVideos(keyword, finalResults.slice(0, 15));
        setAnalysis(report);
      }
    } catch (err: any) {
      alert(err.message || '데이터 수집 중 오류 발생');
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  const saveCurrentSession = () => {
    if (videos.length === 0) {
      alert('저장할 데이터가 없습니다. 먼저 검색을 실행하세요.');
      return;
    }
    const newSession: SavedSession = {
      id: Date.now().toString(),
      name: `${keyword || '전체'} (${getCountryName(selectedCountry)})`,
      timestamp: new Date().toLocaleString(),
      keyword,
      country: selectedCountry,
      mode: searchMode,
      videos,
      analysis
    };
    setSavedSessions([newSession, ...savedSessions.slice(0, 9)]);
    alert('현재 대시보드 데이터가 성공적으로 저장되었습니다.');
  };

  const loadSession = (session: SavedSession) => {
    setKeyword(session.keyword);
    setSelectedCountry(session.country);
    setSearchMode(session.mode as any);
    setVideos(session.videos);
    setAnalysis(session.analysis);
    alert(`${session.name} 데이터를 불러왔습니다.`);
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedSessions(savedSessions.filter(s => s.id !== id));
  };

  const formatCount = (count?: string) => {
    if (!count) return '0';
    const num = parseInt(count);
    if (num >= 10000) return `${(num / 10000).toFixed(1)}만`;
    return `${num.toLocaleString()}`;
  };

  const getCountryName = (code: string) => COUNTRIES.find(c => c.code === code)?.name || code;

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col font-sans overflow-hidden">
      <header className="bg-[#1e293b] border-b border-white/5 p-4 flex items-center shadow-2xl z-50">
        <div className="flex items-center gap-10 w-full max-w-[1800px] mx-auto">
          <div className="flex items-center gap-4 shrink-0">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg">
              <i className="fas fa-radar text-white text-lg"></i>
            </div>
            <div>
              <h1 className="text-[13px] font-black tracking-tighter text-white uppercase italic leading-none">바이럴 헌터</h1>
              <span className="text-[8px] text-blue-400 font-bold tracking-[0.2em] uppercase">멀티 타겟 대시보드</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center bg-[#0f172a] border border-white/10 rounded-lg px-4 py-2 focus-within:border-blue-500/50 transition-all">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-widest mr-4">키워드:</span>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="검색할 키워드를 입력하세요"
                  className="flex-1 bg-transparent text-sm outline-none text-white h-6"
                />
              </div>
              <button onClick={handleSearch} className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black px-10 py-3 rounded flex items-center gap-2 uppercase tracking-widest transition-all shadow-lg shadow-blue-500/10 active:scale-95">
                <i className="fas fa-search"></i> 검색 실행
              </button>
              <button onClick={saveCurrentSession} className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black px-6 py-3 rounded flex items-center gap-2 uppercase tracking-widest transition-all shadow-lg shadow-emerald-500/10 active:scale-95">
                <i className="fas fa-save"></i> 저장
              </button>
            </div>

            <div className="flex items-center gap-2">
              {[
                { id: 'all', label: '전체 (종합)', icon: 'fa-globe' },
                { id: 'shorts', label: '인기 숏츠', icon: 'fa-bolt', activeColor: 'bg-orange-600' },
                { id: 'long', label: '인기 롱폼', icon: 'fa-video' },
                { id: 'channel', label: '인기 채널', icon: 'fa-users' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => setSearchMode(mode.id as any)}
                  className={`flex items-center gap-2 px-5 py-2 rounded text-[9px] font-black transition-all ${searchMode === mode.id ? (mode.activeColor || 'bg-blue-600') + ' text-white shadow-lg' : 'bg-white/5 text-white/30 hover:bg-white/10'}`}
                >
                  <i className={`fas ${mode.icon}`}></i> {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#0f172a] px-6 py-3 rounded-xl border border-white/5 flex flex-col items-end shrink-0 shadow-inner">
             <div className="text-[11px] font-black text-white">{getCountryName(selectedCountry)}</div>
             <div className="text-[8px] text-blue-400 font-bold uppercase tracking-widest">{selectedCountry}_노드 온라인</div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-72 bg-[#1e293b] border-r border-white/5 flex flex-col shadow-2xl">
          <div className="p-5 border-b border-white/5">
            <h2 className="text-[9px] font-black text-white/20 tracking-[0.3em] uppercase italic mb-4">노드 컨트롤 (국가 설정)</h2>
            <div className="relative group">
              <select 
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full bg-[#1e293b] border border-white/10 rounded-lg p-3 text-[11px] font-bold text-white/70 outline-none appearance-none cursor-pointer focus:border-blue-500/50"
              >
                {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
              <i className="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-white/20 pointer-events-none"></i>
            </div>
          </div>

          <div className="p-5 border-b border-white/5 space-y-6 overflow-y-auto custom-scrollbar flex-1">
            <h2 className="text-[9px] font-black text-white/20 tracking-[0.3em] uppercase italic mb-2">시계열 분석 엔진</h2>
            
            <div className="space-y-2">
              <label className="text-[8px] font-black text-white/30 uppercase tracking-widest flex items-center gap-2"><i className="fas fa-bolt text-orange-500"></i> 일간 범위</label>
              <div className="relative">
                <select value={dayRange} onChange={(e) => { setDayRange(e.target.value); setWeekRange('0'); setMonthRange('0'); }} className="w-full bg-[#2d3a4f] border border-white/10 rounded p-2 text-[10px] font-bold text-white/70 outline-none appearance-none cursor-pointer">
                  <option value="0">제한없음</option>
                  {Array.from({ length: 15 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}일 이내</option>)}
                </select>
                <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[8px] text-white/40 pointer-events-none"></i>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[8px] font-black text-white/30 uppercase tracking-widest flex items-center gap-2"><i className="fas fa-chart-line text-blue-500"></i> 주간 범위</label>
              <div className="relative">
                <select value={weekRange} onChange={(e) => { setWeekRange(e.target.value); setDayRange('0'); setMonthRange('0'); }} className="w-full bg-[#2d3a4f] border border-white/10 rounded p-2 text-[10px] font-bold text-white/70 outline-none appearance-none cursor-pointer">
                  <option value="0">제한없음</option>
                  {Array.from({ length: 55 }, (_, i) => i + 1).map(w => <option key={w} value={w}>{w}주일 이내</option>)}
                </select>
                <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[8px] text-white/40 pointer-events-none"></i>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[8px] font-black text-white/30 uppercase tracking-widest flex items-center gap-2"><i className="fas fa-calendar-alt text-emerald-500"></i> 월간 범위</label>
              <div className="relative">
                <select value={monthRange} onChange={(e) => { setMonthRange(e.target.value); setDayRange('0'); setWeekRange('0'); }} className="w-full bg-[#2d3a4f] border border-white/10 rounded p-2 text-[10px] font-bold text-white/70 outline-none appearance-none cursor-pointer">
                  <option value="0">제한없음</option>
                  {Array.from({ length: 60 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}개월 이내</option>)}
                </select>
                <i className="fas fa-chevron-down absolute right-3 top-1/2 -translate-y-1/2 text-[8px] text-white/40 pointer-events-none"></i>
              </div>
            </div>

            <div className="pt-6 border-t border-white/5">
              <h2 className="text-[9px] font-black text-white/20 tracking-[0.3em] uppercase italic mb-4 flex items-center gap-2">
                <i className="fas fa-history text-blue-400"></i> 저장된 대시보드
              </h2>
              <div className="space-y-2">
                {savedSessions.length === 0 ? (
                  <p className="text-[8px] text-white/10 italic">저장된 기록이 없습니다.</p>
                ) : (
                  savedSessions.map(s => (
                    <div 
                      key={s.id} 
                      onClick={() => loadSession(s)}
                      className="group bg-[#0f172a] border border-white/5 rounded p-2.5 cursor-pointer hover:border-blue-500/50 transition-all relative"
                    >
                      <div className="text-[10px] font-bold text-white/60 truncate pr-4">{s.name}</div>
                      <div className="text-[7px] text-white/10 font-mono mt-1">{s.timestamp}</div>
                      <button 
                        onClick={(e) => deleteSession(s.id, e)}
                        className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-500 transition-all"
                      >
                        <i className="fas fa-times text-[10px]"></i>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="p-5 mt-auto bg-[#1e293b]">
            <h2 className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-3">유튜브 인증 토큰 (API KEY)</h2>
            <div className="bg-[#0f172a] border border-white/10 rounded p-3 text-white/40 text-[10px] font-mono tracking-widest truncate">
              <input type="password" value={youtubeApiKey} onChange={(e) => setYoutubeApiKey(e.target.value)} placeholder="인증키를 입력하세요" className="bg-transparent outline-none w-full" />
            </div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col bg-[#0f172a] overflow-hidden">
          <div className="flex-1 overflow-auto custom-scrollbar">
            <table className="w-full border-collapse table-fixed min-w-[1400px]">
              <thead className="sticky top-0 z-20 bg-[#1e293b]/95 backdrop-blur-md border-b border-white/10">
                <tr className="h-14 text-[9px] text-white/20 uppercase font-black text-left tracking-widest">
                  <th className="w-16 px-6 text-center">ID</th>
                  <th className="w-28 px-6 text-center">유형</th>
                  <th className="w-36 px-6 text-center">미리보기</th>
                  <th className="px-6">제목 / 설명 분석</th>
                  <th className="w-56 px-6">채널 메타데이터</th>
                  <th className="w-40 px-6 text-center">지표 (조회수 / 구독자)</th>
                  <th className="w-40 px-6">업로드 일시</th>
                  <th className="w-40 px-6 text-center">AI 인사이트</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {!loading && videos.map((item, idx) => {
                  const recommendation = analysis?.recommendations.find(r => r.videoId === item.id);
                  const youtubeLink = item.type === 'channel' 
                    ? `https://www.youtube.com/channel/${item.id}` 
                    : `https://www.youtube.com/watch?v=${item.id}`;

                  return (
                    <tr key={item.id + idx} className="h-28 hover:bg-white/[0.02] transition-all group">
                      <td className="px-6 text-center font-mono text-[10px] text-white/10">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="px-6 text-center">
                        <span className={`${item.isShorts ? 'bg-orange-600/10 text-orange-500 border-orange-600/20' : 'bg-blue-600/10 text-blue-400 border-blue-600/20'} text-[8px] font-black px-2 py-1 rounded border uppercase tracking-widest`}>
                          {item.type === 'channel' ? '채널' : item.isShorts ? '숏츠' : '일반 영상'}
                        </span>
                      </td>
                      <td className="px-4">
                        <a 
                          href={youtubeLink} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="block aspect-video w-full rounded bg-black overflow-hidden border border-white/5 shadow-xl hover:border-blue-500 transition-all cursor-pointer"
                        >
                          <img src={item.thumbnail} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                        </a>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1.5">
                          <div className="font-bold text-[13px] text-white truncate group-hover:text-blue-400 transition-colors" dangerouslySetInnerHTML={{ __html: item.title }} />
                          <p className="text-[10px] text-white/70 line-clamp-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: item.description }} />
                        </div>
                      </td>
                      <td className="px-6">
                        <div className="flex flex-col gap-0.5">
                           <span className="text-white font-black text-[11px] truncate uppercase">{item.channelTitle}</span>
                           <span className="text-white font-mono italic text-[8px]">ID: {item.channelId.slice(0, 15)}...</span>
                        </div>
                      </td>
                      <td className="px-6 text-center">
                        <div className="flex flex-col font-mono text-white gap-2">
                           {item.type === 'video' ? (
                             <>
                               <div className="flex flex-col leading-none">
                                 <span className="font-black text-[13px] tracking-tight">{formatCount(item.viewCount)}</span>
                                 <span className="text-[7px] font-black opacity-60">조회수</span>
                               </div>
                               <div className="flex flex-col leading-none">
                                 <span className="font-black text-[13px] tracking-tight">{formatCount(item.subscriberCount)}</span>
                                 <span className="text-[7px] font-black opacity-60">구독자</span>
                               </div>
                             </>
                           ) : (
                             <div className="flex flex-col leading-none">
                               <span className="font-black text-[15px] tracking-tight">{formatCount(item.subscriberCount)}</span>
                               <span className="text-[7px] font-black opacity-60 uppercase">채널 구독자</span>
                             </div>
                           )}
                        </div>
                      </td>
                      <td className="px-6 text-white text-[13px] font-mono leading-tight">
                         <div className="font-bold">{new Date(item.publishedAt).toLocaleDateString()}</div>
                         <div className="opacity-90">{new Date(item.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td className="px-6 text-center">
                        {recommendation ? (
                          <div className="text-orange-500 font-black text-[8px] uppercase tracking-widest flex items-center justify-center gap-1">
                             <i className="fas fa-sparkles"></i> 고성장 바이럴
                          </div>
                        ) : <span className="text-white/5 font-black text-[8px] uppercase tracking-widest">보통</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loading && (
              <div className="h-full flex flex-col items-center justify-center gap-4 py-40">
                <div className="w-10 h-10 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500">데이터 처리 중...</span>
              </div>
            )}
            {!loading && videos.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center py-40 opacity-20 text-center">
                <i className="fas fa-search text-5xl mb-4"></i>
                <p className="text-[12px] font-black uppercase tracking-widest leading-relaxed">데이터가 없습니다.<br/>검색을 실행하거나 저장된 세션을 불러오세요.</p>
              </div>
            )}
          </div>

          <footer className="bg-[#1e293b] border-t border-white/5 p-6 grid grid-cols-12 gap-10 shadow-2xl z-40">
            <div className="col-span-5 space-y-4">
              <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] flex items-center gap-2"><i className="fas fa-microchip"></i> AI 분석 스트림</h4>
              <div className="text-[11px] text-white/40 leading-relaxed italic border-l border-blue-500/30 pl-4 py-1 h-20 overflow-y-auto custom-scrollbar whitespace-pre-wrap">
                {analyzing ? "Gemini 분석 진행 중..." : (analysis?.summary || "AI 분석 결과가 여기에 표시됩니다.")}
              </div>
            </div>

            <div className="col-span-4 space-y-4">
              <h4 className="text-[10px] font-black text-orange-500 uppercase tracking-[0.3em] flex items-center gap-2"><i className="fas fa-fire-alt"></i> 바이럴 모멘텀</h4>
              <div className="flex flex-wrap gap-2">
                {analysis?.trends.map((t, i) => <span key={i} className="text-[8px] bg-[#0f172a] border border-orange-500/20 px-3 py-1.5 rounded text-orange-400 font-bold tracking-wider"># {t}</span>) || <span className="text-[8px] text-white/5 italic">데이터 없음</span>}
              </div>
            </div>

            <div className="col-span-3 space-y-4">
              <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em] flex items-center gap-2"><i className="fas fa-database"></i> 시스템 상태</h4>
              <div className="bg-[#0f172a] p-3 rounded border border-white/5 space-y-2.5 font-mono text-[9px]">
                <div className="flex justify-between"><span className="text-white/20 uppercase">노드_지역</span><span className="text-blue-400 font-bold">{getCountryName(selectedCountry)}</span></div>
                <div className="flex justify-between"><span className="text-white/20 uppercase">데이터_행</span><span className="text-white">{videos.length} 건</span></div>
                <div className="flex justify-between"><span className="text-white/20 uppercase">저장된_세션</span><span className="text-emerald-400 font-bold">{savedSessions.length} / 10</span></div>
                <div className="flex justify-between"><span className="text-white/20 uppercase">상태</span><span className="text-emerald-500 font-bold">온라인</span></div>
              </div>
            </div>
          </footer>
        </main>
      </div>

      <style>{`.custom-scrollbar::-webkit-scrollbar { width: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 2px; }`}</style>
    </div>
  );
};

export default App;
