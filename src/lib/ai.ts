// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractJson(text: string): any {
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    /* fall through to a looser parse */
  }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      /* fall through */
    }
  }
  throw new Error('AI response was not valid JSON: ' + cleaned.slice(0, 180));
}

interface Options { jsonMode?: boolean }

/** Calls Anthropic directly from the browser with the visitor's own key. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callClaude(prompt: string, apiKey: string, { jsonMode = false }: Options = {}): Promise<any> {
  const key = (apiKey || '').trim();
  if (!key) throw new Error('Add your Anthropic API key to use AI features.');
  const body: Record<string, unknown> = { model: 'claude-sonnet-5-5', max_tokens: 1400, messages: [{ role: 'user', content: prompt }] };
  if (jsonMode) body.system = 'You output ONLY valid JSON. No markdown code fences, no commentary, no explanation before or after.';
  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the Anthropic API. Check your internet connection.');
  }
  let data: { error?: { message?: string }; content?: { type: string; text: string }[] };
  try {
    data = await res.json();
  } catch {
    throw new Error('Got a non-JSON response from the API (status ' + res.status + ').');
  }
  if (!res.ok) {
    const apiMsg = data && data.error && data.error.message ? data.error.message : JSON.stringify(data).slice(0, 200);
    throw new Error('API error (' + res.status + '): ' + apiMsg);
  }
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  if (!text.trim()) throw new Error('Empty response from the API.');
  return jsonMode ? extractJson(text) : text.trim();
}
