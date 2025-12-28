
import { GoogleGenAI, Type } from "@google/genai";
import { YouTubeVideo, GeminiAnalysis } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Fix: Use process.env.API_KEY directly as per GenAI coding guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async analyzeVideos(keyword: string, videos: YouTubeVideo[]): Promise<GeminiAnalysis> {
    const videoDataString = videos.map(v => 
      `제목: ${v.title}, 채널: ${v.channelTitle} (개설일: ${v.channelOpenedAt}), 조회수: ${v.viewCount}, 설명: ${v.description}`
    ).join('\n---\n');

    const prompt = `
      유튜브에서 "${keyword}" 키워드로 검색된 데이터입니다. 당신의 목표는 '급성장 중인 신규 채널'과 '바이럴 징후가 보이는 영상'을 찾아내는 것입니다.
      모든 응답은 반드시 한국어로 작성하십시오.

      분석 데이터:
      ${videoDataString}

      전문가적 분석 요청 사항:
      1. 전체적인 시장 트렌드 요약 (summary): 현재 이 키워드에서 어떤 콘텐츠가 대세인지 분석하십시오.
      2. '떡상' 예감 영상 추천 (recommendations): 
         - 채널 개설일이 최근인데 조회수가 높은 경우
         - 영상 업로드 대비 조회수 유입 속도가 비정상적으로 빠른 경우
         위 조건에 부합하는 영상을 우선적으로 추천하고 그 이유를 '성장 잠재력' 관점에서 설명하십시오.
      3. 핵심 바이럴 키워드 및 트렌드 (trends): 시청자들을 자극하고 있는 핵심 요소들을 추출하십시오.
    `;

    // Fix: Use ai.models.generateContent directly with model name and prompt as per guidelines
    const response = await this.ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "시장 트렌드 및 데이터 요약 (한국어)" },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  videoId: { type: Type.STRING },
                  reason: { type: Type.STRING, description: "급성장 및 바이럴 징후에 대한 분석 이유 (한국어)" }
                },
                required: ["videoId", "reason"]
              }
            },
            trends: {
              type: Type.ARRAY,
              items: { type: Type.STRING, description: "바이럴 트렌드 키워드 (한국어)" }
            }
          },
          required: ["summary", "recommendations", "trends"]
        }
      }
    });

    try {
      // Fix: Safely handle response text property (string | undefined) and trim it before parsing
      const jsonStr = response.text?.trim() || "{}";
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("Gemini 분석 파싱 실패", e);
      return {
        summary: "데이터 분석 중 오류가 발생했습니다. 다시 시도해 주세요.",
        recommendations: [],
        trends: []
      };
    }
  }
}
