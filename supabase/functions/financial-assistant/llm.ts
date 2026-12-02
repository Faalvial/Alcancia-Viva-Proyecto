/**
 * Capa de abstracción del LLM (PC4: «se recomienda una capa de abstracción para cambiar de
 * proveedor»). La función del asistente solo conoce la interfaz `LlmProvider`; el proveedor
 * concreto se elige con variables de entorno (secretos de Supabase), sin tocar el código:
 *
 *   LLM_PROVIDER = groq (por defecto) | openai | openrouter | ollama | compatible
 *   GROQ_API_KEY                  → clave de Groq (proveedor por defecto)
 *   LLM_API_KEY, LLM_BASE_URL     → para cualquier API compatible con OpenAI
 *   LLM_MODEL, LLM_TRANSCRIBE_MODEL → modelos opcionales
 *
 * Todos los proveedores listados exponen la API de OpenAI (/chat/completions y, la mayoría,
 * /audio/transcriptions), así que comparten una sola implementación.
 */

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface ChatOptions { json?: boolean; temperature?: number; maxTokens?: number; timeoutMs?: number }
export interface LlmProvider {
  readonly name: string;
  readonly ready: boolean;
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<string>;
  /** Voz a texto (opcional: si el proveedor no la ofrece, la app usa la vía escrita). */
  transcribe?(audio: Uint8Array, mimeType: string, options?: { language?: string; prompt?: string }): Promise<string>;
}

type Env = (name: string) => string | undefined;

/** catalogo de proveedores */
const PRESETS: Record<string, { baseUrl: string; model: string; transcribeModel?: string; keyVar: string }> = {
  groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b', transcribeModel: 'whisper-large-v3-turbo', keyVar: 'GROQ_API_KEY' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', transcribeModel: 'whisper-1', keyVar: 'LLM_API_KEY' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-oss-20b', keyVar: 'LLM_API_KEY' },
  ollama: { baseUrl: 'http://localhost:11434/v1', model: 'llama3.1', keyVar: 'LLM_API_KEY' },
  compatible: { baseUrl: '', model: '', keyVar: 'LLM_API_KEY' },
};

export class ProviderError extends Error {
  readonly provider: string;
  readonly status: number;
  constructor(provider: string, status: number) { super(`${provider} respondió ${status}`); this.provider = provider; this.status = status; }
}

/** Implementación común para APIs compatibles con OpenAI. */
export function openAiCompatible(name: string, config: { baseUrl: string; apiKey: string; model: string; transcribeModel?: string }, fetcher: typeof fetch = fetch): LlmProvider {
  const base = config.baseUrl.replace(/\/+$/, '');
  const auth = config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {};
  const provider: LlmProvider = {
    name,
    ready: Boolean(base && config.model && (config.apiKey || name === 'ollama')),
    async chat(messages, { json = false, temperature = 0.1, maxTokens = 1200, timeoutMs = 20000 } = {}) {
      const response = await fetcher(`${base}/chat/completions`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: config.model, temperature, max_completion_tokens: maxTokens, ...(json ? { response_format: { type: 'json_object' } } : {}), messages }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new ProviderError(name, response.status);
      const result = await response.json();
      const answer = result?.choices?.[0]?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) throw new ProviderError(name, 204);
      return answer;
    },
  };
  if (config.transcribeModel) {
    provider.transcribe = async (audio, mimeType, { language = 'es', prompt = '' } = {}) => {
      const extension = /mp4|m4a|aac/.test(mimeType) ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : mimeType.includes('wav') ? 'wav' : mimeType.includes('mpeg') ? 'mp3' : 'webm';
      const form = new FormData();
      form.append('file', new Blob([audio], { type: mimeType }), `voz.${extension}`);
      form.append('model', config.transcribeModel!);
      form.append('language', language);
      form.append('response_format', 'json');
      form.append('temperature', '0');
      if (prompt) form.append('prompt', prompt);
      const response = await fetcher(`${base}/audio/transcriptions`, { method: 'POST', headers: auth, body: form, signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new ProviderError(name, response.status);
      const result = await response.json();
      return typeof result?.text === 'string' ? result.text.trim() : '';
    };
  }
  return provider;
}

/** Elige el proveedor según las variables de entorno. Groq si no se indica otro. */
export function providerFromEnv(env: Env, fetcher: typeof fetch = fetch): LlmProvider {
  const name = (env('LLM_PROVIDER') || 'groq').toLowerCase();
  const preset = PRESETS[name] || PRESETS.compatible;
  return openAiCompatible(name, {
    baseUrl: env('LLM_BASE_URL') || preset.baseUrl,
    apiKey: env(preset.keyVar) || env('LLM_API_KEY') || '',
    model: env('LLM_MODEL') || preset.model,
    transcribeModel: env('LLM_TRANSCRIBE_MODEL') || preset.transcribeModel,
  }, fetcher);
}
