
import { GoogleGenAI } from "@google/genai";
import { MockupType } from "../types";

const TIMEOUT_MS = 60000; // 60 seconds timeout

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment configuration.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper to handle timeouts
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number, errorMessage: string): Promise<T> => {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
  });

  return Promise.race([
    promise.then((result) => {
      clearTimeout(timer);
      return result;
    }),
    timeoutPromise
  ]);
};

/**
 * Generates a design pattern or isolated element, optionally using a reference image.
 */
export const generateDesign = async (
  prompt: string, 
  mode: 'ELEMENT' | 'PATTERN',
  referenceImage?: string
): Promise<string> => {
  const ai = getClient();
  const model = "gemini-2.5-flash-image"; 

  let systemPrompt = "";
  if (mode === 'PATTERN') {
    systemPrompt = `You are an expert home textile designer. Create a seamless, high-quality surface pattern design based on the user's description.
    The image must be a flat texture view, perfectly seamless, suitable for fabric printing. 
    No perspective, no shadows, just the flat pattern artwork. High resolution.`;
  } else {
    systemPrompt = `You are an expert textile artist. Create a high-quality isolated design element for textile printing. 
    The element should be on a solid white background, suitable for use as a motif. 
    Artistic, detailed, and clear.`;
  }

  const parts: any[] = [{ text: systemPrompt + `\n\nUser Description (Chinese): ${prompt}` }];

  // Add reference image if provided
  if (referenceImage) {
    const base64Data = referenceImage.split(',')[1] || referenceImage;
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: base64Data
      }
    });
    parts.push({ text: "Please strictly follow the artistic style, brushwork, and color palette of the provided Reference Image, while applying it to the subject matter described in the User Description." });
  }

  const generatePromise = async () => {
    try {
        const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
            imageConfig: { aspectRatio: "1:1" }
        }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
        }
        throw new Error("No image data received from Gemini.");
    } catch (e: any) {
        if (e.message?.includes('429')) {
             throw new Error("请求过于频繁，请休息一下再试。");
        }
        throw e;
    }
  };

  return withTimeout(generatePromise(), TIMEOUT_MS, "生成超时。请检查网络或稍后重试。");
};

/**
 * Generates design suggestions based on the generated image.
 */
export const analyzePatternAndSuggest = async (patternBase64: string): Promise<string[]> => {
  const ai = getClient();
  const model = "gemini-2.5-flash";

  const base64Data = patternBase64.split(',')[1] || patternBase64;

  const prompt = `分析这张家纺图案设计。请提供3个具体的、极具想象力的变体设计建议，帮助设计师拓展思路。
  要求：
  1. 第一个建议关注色彩或氛围的转换（例如：莫兰迪色系、高饱和度波普风）。
  2. 第二个建议关注风格的大胆跨越（例如：将古典花卉转化为赛博朋克风格、或水墨渲染风格）。
  3. 第三个建议关注元素的解构或重组，甚至可以天马行空（例如：加入深海生物元素、外太空纹理、错视艺术效果）。
  
  请直接返回这3个建议的JSON字符串数组。不要使用Markdown格式。语言必须是中文。`;

  const analysisPromise = async () => {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/png", data: base64Data } }
        ]
      }
    });

    const text = response.text || "[]";
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    try {
        return JSON.parse(cleanText);
    } catch (e) {
        console.warn("Failed to parse JSON suggestions", e);
        return ["尝试使用更柔和的粉彩配色", "将图案风格改为手绘水彩效果", "加入一些几何图形作为背景纹理"];
    }
  };

  // Short timeout for analysis, fail quietly
  try {
      return await withTimeout(analysisPromise(), 20000, "Analysis timeout");
  } catch (e) {
      console.warn("Analysis skipped due to timeout/error");
      return ["变换为黑白极简风格", "尝试添加金属质感纹理", "改为抽象几何构图"];
  }
};

/**
 * Generates a realistic mockup. Supports standard types and custom scene upload.
 */
export const generateMockup = async (
  patternBase64: string, 
  mockupType: MockupType,
  customSceneBase64?: string,
  customTargetPrompt?: string
): Promise<string> => {
  const ai = getClient();
  const model = "gemini-2.5-flash-image"; 

  const patternData = patternBase64.split(',')[1] || patternBase64;
  const parts: any[] = [];

  let prompt = "";

  if (mockupType === MockupType.CUSTOM && customSceneBase64 && customTargetPrompt) {
    const sceneData = customSceneBase64.split(',')[1] || customSceneBase64;
    
    // Add Scene Image
    parts.push({ inlineData: { mimeType: "image/png", data: sceneData } });
    // Add Pattern Image
    parts.push({ inlineData: { mimeType: "image/png", data: patternData } });
    
    prompt = `Image 1 is the room scene. Image 2 is the textile pattern. 
    Modify Image 1 by applying the pattern from Image 2 onto the '${customTargetPrompt}'. 
    Maintain the original lighting, shadows, folds, and perspective of Image 1 perfectly. 
    The result should look like a real photo of the room with the new fabric applied.`;
  } else {
    // Standard Mockup
    const typeMapping: Record<string, string> = {
      '床品四件套': 'Luxury Bedding Set (Duvet cover and pillows)',
      '落地窗帘': 'Floor-to-ceiling Curtains',
      '沙发抱枕': 'Decorative Sofa Cushions',
      '餐桌桌布': 'Elegant Dining Tablecloth'
    };

    const englishType = typeMapping[mockupType] || mockupType;

    parts.push({ inlineData: { mimeType: "image/png", data: patternData } });
    prompt = `A professional interior design photography shot of ${englishType}. 
    The fabric of the ${englishType} features the exact pattern provided in the input image. 
    Photorealistic, cinematic lighting, high resolution, cozy home atmosphere. 
    Ensure the pattern wraps naturally around the fabric folds and textures.`;
  }

  parts.push({ text: prompt });

  const mockupPromise = async () => {
    const response = await ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        imageConfig: { aspectRatio: "4:3" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No mockup image generated.");
  };

  return withTimeout(mockupPromise(), TIMEOUT_MS, "贴样生成超时，请稍后重试。");
};
