import test from 'node:test';
import assert from 'node:assert/strict';
import { providerFromEnv, openAiCompatible, ProviderError } from '../supabase/functions/financial-assistant/llm.ts';

const env = (vars) => (name) => vars[name];
function fakeFetch(reply) {
  const calls = [];
  const fetcher = async (url, init) => { calls.push({ url, init }); return reply(url, init); };
  return { calls, fetcher };
}
const ok = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

test('Groq es el proveedor por defecto y usa GROQ_API_KEY', async () => {
  const { calls, fetcher } = fakeFetch(() => ok({ choices: [{ message: { content: 'Hola' } }] }));
  const llm = providerFromEnv(env({ GROQ_API_KEY: 'k' }), fetcher);
  assert.equal(llm.name, 'groq');
  assert.equal(llm.ready, true);
  assert.equal(await llm.chat([{ role: 'user', content: 'hola' }]), 'Hola');
  assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer k');
  assert.equal(JSON.parse(calls[0].init.body).model, 'openai/gpt-oss-20b');
  assert.equal(typeof llm.transcribe, 'function');
});

test('se cambia de proveedor solo con variables de entorno', async () => {
  const { calls, fetcher } = fakeFetch(() => ok({ choices: [{ message: { content: '{"type":"expense"}' } }] }));
  const llm = providerFromEnv(env({ LLM_PROVIDER: 'openai', LLM_API_KEY: 'sk', LLM_MODEL: 'gpt-x' }), fetcher);
  await llm.chat([{ role: 'user', content: 'x' }], { json: true });
  assert.equal(calls[0].url, 'https://api.openai.com/v1/chat/completions');
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.model, 'gpt-x');
  assert.deepEqual(body.response_format, { type: 'json_object' });
  const custom = providerFromEnv(env({ LLM_PROVIDER: 'compatible', LLM_BASE_URL: 'https://mi-ia.test/v1/', LLM_API_KEY: 'z', LLM_MODEL: 'm' }), fetcher);
  assert.equal(custom.ready, true);
  assert.equal(custom.transcribe, undefined, 'sin modelo de voz no ofrece transcripción');
  assert.equal(providerFromEnv(env({})).ready, false, 'sin clave no está listo');
});

test('errores del proveedor y respuestas vacías se reportan', async () => {
  const failing = openAiCompatible('groq', { baseUrl: 'https://x.test', apiKey: 'k', model: 'm' }, async () => new Response('', { status: 429 }));
  await assert.rejects(failing.chat([{ role: 'user', content: 'x' }]), (e) => e instanceof ProviderError && e.status === 429);
  const empty = openAiCompatible('groq', { baseUrl: 'https://x.test', apiKey: 'k', model: 'm' }, async () => ok({ choices: [{ message: { content: ' ' } }] }));
  await assert.rejects(empty.chat([{ role: 'user', content: 'x' }]));
});

test('la transcripción envía el audio como formulario', async () => {
  const { calls, fetcher } = fakeFetch(() => ok({ text: ' gasté 8 soles ' }));
  const llm = providerFromEnv(env({ GROQ_API_KEY: 'k' }), fetcher);
  assert.equal(await llm.transcribe(new Uint8Array([1, 2, 3]), 'audio/mp4', { language: 'es' }), 'gasté 8 soles');
  assert.equal(calls[0].url, 'https://api.groq.com/openai/v1/audio/transcriptions');
  assert.equal(calls[0].init.body.get('model'), 'whisper-large-v3-turbo');
  assert.equal(calls[0].init.body.get('file').name, 'voz.m4a');
});
