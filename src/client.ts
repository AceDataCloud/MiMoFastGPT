const endpoint = 'https://api.acedata.cloud/mimo/chat/completions';
export const mimoModels = ['mimo-v2.6-pro', 'mimo-v2.6-flash'] as const;
const maxInput = 8000;
const maxOutput = 2048;
export const finishReasons = ['stop', 'length'] as const;

export type TextInput = { model?: (typeof mimoModels)[number]; prompt: string; confirmed: boolean };
export type TextOutput = {
  answer: string;
  requestedModel: string;
  reportedModel: string;
  finishReason: (typeof finishReasons)[number];
  promptTokens: number | null;
  completionTokens: number | null;
  traceId: string;
};

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
function tokens(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

export async function complete(input: TextInput, apiKey: string): Promise<TextOutput> {
  const key = apiKey.trim();
  if (!key || /^Bearer\s/i.test(key))
    throw new Error('Enter the application API key without the Bearer prefix.');
  const prompt = input.prompt.trim();
  if (!prompt || prompt.length > maxInput)
    throw new Error(`Enter text up to ${maxInput} characters.`);
  if (input.confirmed !== true)
    throw new Error('Confirm the billable request before running this tool.');

  // FastGPT can invoke the handler directly without applying the manifest defaults.
  const model = input.model === undefined ? mimoModels[0] : input.model;
  if (!mimoModels.includes(model)) throw new Error('Select MiMo 2.6 Pro or MiMo 2.6 Flash.');

  const payload = {
    model,
    messages: [{ role: 'user', content: prompt }],
    stream: false,
    max_completion_tokens: maxOutput,
    thinking: { type: 'disabled' }
  };
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(60_000)
    });
  } catch {
    throw new Error(
      'Could not confirm the completion request. Check the original application request before retrying.'
    );
  }
  if (!response.ok)
    throw new Error(
      `Ace Data Cloud HTTP ${response.status}. Check application access and the original request.`
    );
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('Ace Data Cloud returned invalid JSON.');
  }
  const reply = object(body);
  const choice =
    Array.isArray(reply?.choices) && reply.choices.length === 1
      ? object(reply.choices[0])
      : undefined;
  const message = object(choice?.message);
  const reason = finishReasons.find((value) => value === choice?.finish_reason);
  const reportedModel = typeof reply?.model === 'string' ? reply.model : '';
  if (
    !reply ||
    reply.error ||
    !message ||
    message.role !== 'assistant' ||
    !reason ||
    typeof message.content !== 'string' ||
    !message.content.trim()
  ) {
    throw new Error('Ace Data Cloud did not return a usable final text completion.');
  }
  if (reportedModel !== model)
    throw new Error('Ace Data Cloud returned an unexpected model for this operation.');
  const usage = object(reply.usage);
  return {
    answer: message.content,
    requestedModel: model,
    reportedModel,
    finishReason: reason,
    promptTokens: tokens(usage?.prompt_tokens),
    completionTokens: tokens(usage?.completion_tokens),
    traceId:
      typeof reply.trace_id === 'string'
        ? reply.trace_id
        : (response.headers.get('x-trace-id') ?? '')
  };
}
