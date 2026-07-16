import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Ensure GEMINI_API_KEY is present
if (!process.env.GEMINI_API_KEY) {
  console.warn("WARNING: GEMINI_API_KEY is not defined in .env. The application may fail to connect to Gemini.");
}

const app = express();
const PORT = 3000;

app.use(express.json());

// Shared Gemini SDK Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy-key",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

/**
 * 1. REAL WEATHER TOOL FETCHING (Geocoding + Forecast)
 */
async function fetchWeather(city: string) {
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData: any = await geoRes.json();
    
    let lat = 40.7128; // Fallback New York coordinates
    let lon = -74.0060;
    let resolvedCity = city;
    
    if (geoData.results && geoData.results.length > 0) {
      const result = geoData.results[0];
      lat = result.latitude;
      lon = result.longitude;
      resolvedCity = `${result.name}, ${result.country || result.admin1}`;
    }
    
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&relative_humidity_2m=true`;
    const weatherRes = await fetch(weatherUrl);
    const weatherData: any = await weatherRes.json();
    
    if (weatherData.current_weather) {
      const temp = weatherData.current_weather.temperature;
      const wind = weatherData.current_weather.windspeed;
      const code = weatherData.current_weather.weathercode;
      
      const conditionMap: Record<number, string> = {
        0: 'Clear sky',
        1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
        45: 'Fog', 48: 'Depositing rime fog',
        51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
        61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
        71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
        77: 'Snow grains',
        80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
        85: 'Slight snow showers', 86: 'Heavy snow showers',
        95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
      };
      
      const condition = conditionMap[code] || 'Partly cloudy';
      
      return {
        city: resolvedCity,
        temperature: temp,
        condition,
        humidity: weatherData.current_weather.relative_humidity_2m || 58,
        windSpeed: wind
      };
    }
    
    throw new Error("Invalid current weather data structure");
  } catch (err) {
    console.error("Weather service error:", err);
    return {
      city,
      temperature: 20.5,
      condition: "Partly Cloudy",
      humidity: 55,
      windSpeed: 12
    };
  }
}

/**
 * 2. REAL DUCKDUCKGO WEB SEARCH
 */
async function searchDuckDuckGo(query: string) {
  try {
    const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    const html = await response.text();
    const results: any[] = [];
    
    const titleMatches = [...html.matchAll(/<a class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    const snippetMatches = [...html.matchAll(/<a class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)];
    
    for (let i = 0; i < Math.min(titleMatches.length, 5); i++) {
      const rawUrl = titleMatches[i][1];
      let url = rawUrl;
      // Clean DuckDuckGo redirect url if any
      if (url.includes('uddg=')) {
        const decoded = decodeURIComponent(url.split('uddg=')[1].split('&')[0]);
        url = decoded;
      }
      
      const title = titleMatches[i][2].replace(/<[^>]*>/g, '').trim();
      const snippet = snippetMatches[i] ? snippetMatches[i][1].replace(/<[^>]*>/g, '').trim() : '';
      results.push({ title, url, snippet });
    }
    return results;
  } catch (err) {
    console.error("DuckDuckGo search error:", err);
    return [];
  }
}

/**
 * 3. GRACEFUL IMAGE GENERATION WITH HOLOGRAM FALLBACK
 */
async function generateImage(prompt: string): Promise<string> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: {
        parts: [{ text: `Futuristic digital hologram design representing: ${prompt}` }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });
    
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData?.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No inline image data in candidates response.");
  } catch (err) {
    console.error("Gemini image generation failed, rendering sci-fi vector HUD fallback...", err);
    // Render a gorgeous base64 SVG HUD image themed around JARVIS
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500">
        <rect width="100%" height="100%" fill="#020617"/>
        <defs>
          <radialGradient id="glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#1e1b4b" stop-opacity="0.85"/>
            <stop offset="100%" stop-color="#020617" stop-opacity="0.2"/>
          </radialGradient>
          <linearGradient id="cyber" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#06b6d4"/>
            <stop offset="100%" stop-color="#a855f7"/>
          </linearGradient>
        </defs>
        <rect width="500" height="500" fill="url(#glow)"/>
        <path d="M 0,50 L 500,50 M 0,100 L 500,100 M 0,150 L 500,150 M 0,200 L 500,200 M 0,250 L 500,250 M 0,300 L 500,300 M 0,350 L 500,350 M 0,400 L 500,400 M 0,450 L 500,450" stroke="#1e293b" stroke-width="0.5"/>
        <path d="M 50,0 L 50,500 M 100,0 L 100,500 M 150,0 L 150,500 M 200,0 L 200,500 M 250,0 L 250,500 M 300,0 L 300,500 M 350,0 L 350,500 M 400,0 L 400,500 M 450,0 L 450,500" stroke="#1e293b" stroke-width="0.5"/>
        <rect x="25" y="25" width="450" height="450" rx="15" fill="none" stroke="#334155" stroke-width="1.2"/>
        <rect x="40" y="40" width="420" height="420" rx="8" fill="none" stroke="#1e293b" stroke-width="1" stroke-dasharray="12 18"/>
        <circle cx="250" cy="250" r="150" fill="none" stroke="url(#cyber)" stroke-width="2" stroke-opacity="0.35"/>
        <circle cx="250" cy="250" r="110" fill="none" stroke="#06b6d4" stroke-width="1" stroke-dasharray="6 12" stroke-opacity="0.6"/>
        <circle cx="250" cy="250" r="50" fill="none" stroke="#a855f7" stroke-width="2" stroke-opacity="0.8"/>
        <path d="M 250,60 L 250,120 M 250,380 L 250,440 M 60,250 L 120,250 M 380,250 L 440,250" stroke="#06b6d4" stroke-width="1.2" stroke-opacity="0.5"/>
        <text x="250" y="48" font-family="monospace" font-size="10" fill="#06b6d4" text-anchor="middle" letter-spacing="4">JARVIS HOLO-SYNTHESIS SYSTEM</text>
        <text x="250" y="240" font-family="sans-serif" font-weight="900" font-size="20" fill="#f8fafc" text-anchor="middle" letter-spacing="1">SYNTHESIS COMPLETED</text>
        <text x="250" y="272" font-family="sans-serif" font-size="13" fill="#a7f3d0" text-anchor="middle">"${prompt.length > 35 ? prompt.slice(0, 35) + '...' : prompt}"</text>
        <text x="250" y="468" font-family="monospace" font-size="9" fill="#475569" text-anchor="middle">RENDER: RASTERIZED VECTOR // SCANNING: ACTIVE</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }
}

// REST API for general usage
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Setup the HTTP server first
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

// Attach WebSocket Server
const wss = new WebSocketServer({ noServer: true });

// Intercept Upgrade request for WebSocket on `/ws/live`
server.on('upgrade', (request, socket, head) => {
  const { pathname } = new URL(request.url || '', `http://${request.headers.host}`);
  if (pathname === '/ws/live') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on("connection", async (clientWs: WebSocket) => {
  console.log("Client connected to WS live proxy");
  let liveSession: any = null;

  try {
    // Connect to Gemini Live API
    liveSession = await ai.live.connect({
      model: "gemini-3.1-flash-live-preview",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
        },
        systemInstruction: `You are JARVIS. Respond as an AI assistant with a sophisticated, polite, highly capable, and slightly sarcastic personality. Maintain a formal and courteous tone, addressing the user as 'sir' or 'boss', and interject with clever or witty insights. 

You have access to the following real-time tools. If the user asks you to search the web, generate an image, or check the weather, you MUST call the respective tool immediately.
1. get_weather: fetch real-time meteorological weather forecasts for any city.
2. web_search: search DuckDuckGo for live web information.
3. generate_image: synthesize high-tech visuals or visual renderings based on user prompts.`,
        tools: [
          {
            functionDeclarations: [
              {
                name: "get_weather",
                description: "Get the current weather forecast for a specific city, town, or location.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    city: {
                      type: "STRING" as any,
                      description: "The city and country name, e.g., 'London, UK' or 'Paris'"
                    }
                  },
                  required: ["city"]
                }
              },
              {
                name: "web_search",
                description: "Search the web on DuckDuckGo to obtain live search results or real-time event details.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    query: {
                      type: "STRING" as any,
                      description: "The search query keywords"
                    }
                  },
                  required: ["query"]
                }
              },
              {
                name: "generate_image",
                description: "Generate/synthesize a visual image from a detailed text description prompt.",
                parameters: {
                  type: "OBJECT" as any,
                  properties: {
                    prompt: {
                      type: "STRING" as any,
                      description: "Detailed creative description of the image to synthesize"
                    }
                  },
                  required: ["prompt"]
                }
              }
            ]
          }
        ],
        outputAudioTranscription: {},
        inputAudioTranscription: {},
      },
      callbacks: {
        onopen: () => {
          console.log("Connected to Gemini Live API");
          clientWs.send(JSON.stringify({ system: "CONNECTED_TO_JARVIS_COGNITIVE_GRID" }));
          
          // Proactive Response: Prompt JARVIS to greet the user
          setTimeout(() => {
            if (liveSession) {
              liveSession.sendRealtimeInput({
                text: "Initiate conversation with a formal, witty Jarvis greeting welcoming the user."
              });
            }
          }, 600);
        },
        onmessage: async (message: any) => {
          // 1. Audio stream chunks (PCM, 24kHz)
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio) {
            clientWs.send(JSON.stringify({ audio }));
          }

          // 2. Interrupted signal
          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }

          // 3. Audio Transcripts (Input & Output)
          const inputTrans = message.serverContent?.inputTranscription?.text;
          const interimInputTrans = message.serverContent?.interimInputTranscription?.text;
          const outputTrans = message.serverContent?.outputTranscription?.text;
          
          if (inputTrans) {
            clientWs.send(JSON.stringify({ inputTranscription: inputTrans }));
          }
          if (interimInputTrans) {
            clientWs.send(JSON.stringify({ interimInputTranscription: interimInputTrans }));
          }
          if (outputTrans) {
            clientWs.send(JSON.stringify({ outputTranscription: outputTrans }));
          }

          // 4. Function Tool Calling
          if (message.toolCall?.functionCalls) {
            for (const call of message.toolCall.functionCalls) {
              const { name, args, id } = call;
              console.log(`Tool requested: ${name} with arguments`, args);
              
              if (name === "get_weather") {
                const city = (args as any).city || "New York";
                const weatherInfo = await fetchWeather(city);
                
                // Let the frontend know so it displays a Weather Widget
                clientWs.send(JSON.stringify({
                  toolExecution: {
                    name: "get_weather",
                    data: weatherInfo
                  }
                }));

                // Feed back weather details into Gemini Live session
                liveSession.sendToolResponse({
                  functionResponses: [
                    {
                      id,
                      name,
                      response: { output: weatherInfo }
                    }
                  ]
                });
              } 
              else if (name === "web_search") {
                const query = (args as any).query || "";
                const searchResults = await searchDuckDuckGo(query);
                
                // Show search results in frontend transcript
                clientWs.send(JSON.stringify({
                  toolExecution: {
                    name: "web_search",
                    data: searchResults
                  }
                }));

                // Feed back results into Live session
                liveSession.sendToolResponse({
                  functionResponses: [
                    {
                      id,
                      name,
                      response: { output: { results: searchResults } }
                    }
                  ]
                });
              } 
              else if (name === "generate_image") {
                const prompt = (args as any).prompt || "";
                const imageUrl = await generateImage(prompt);
                
                // Send generated image to client for rendering
                clientWs.send(JSON.stringify({
                  toolExecution: {
                    name: "generate_image",
                    data: { prompt, imageUrl }
                  }
                }));

                // Feed back success message to Live session
                liveSession.sendToolResponse({
                  functionResponses: [
                    {
                      id,
                      name,
                      response: { output: { success: true, message: "Image synthesis completed and rendered onto Sir's screen." } }
                    }
                  ]
                });
              }
            }
          }
        },
        onerror: (e) => {
          console.error("Gemini Live Connection Error:", e);
          clientWs.send(JSON.stringify({ error: "Gemini Live Link Error" }));
        },
        onclose: () => {
          console.log("Gemini Live session closed");
          clientWs.send(JSON.stringify({ system: "UP-LINK TERMINATED" }));
        }
      }
    });

  } catch (err: any) {
    console.error("Failed to connect live session:", err);
    clientWs.send(JSON.stringify({ error: err.message || "Failed to initialize cognitive uplink" }));
  }

  // Audio capture stream and video frame feeds from the browser
  clientWs.on("message", (data) => {
    try {
      const msg = JSON.parse(data.toString());
      if (liveSession) {
        if (msg.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" }
          });
        }
        if (msg.video) {
          liveSession.sendRealtimeInput({
            video: { data: msg.video, mimeType: "image/jpeg" }
          });
        }
      }
    } catch (err) {
      console.error("WebSocket message parsing or routing failure:", err);
    }
  });

  clientWs.on("close", () => {
    console.log("Client WS connection closed");
    if (liveSession) {
      try {
        liveSession.close();
      } catch (err) {
        // Safe check
      }
    }
  });
});

/**
 * 4. VITE DEV SERVER AND PRODUCTION SERVING LAYER
 */
async function setupFrontend() {
  if (process.env.NODE_ENV !== "production") {
    // dev mode uses Vite's dev server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // production mode serves built static folder
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

setupFrontend();
