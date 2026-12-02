import { afterEach, expect, test, vi } from 'vitest';
import { complete, mimoModels, type TextInput } from './client.js';

const input = { model: mimoModels[0], prompt: 'Summarize these meeting notes.', confirmed: true };
const requestedModel = input.model;
const terminal = {
  model: requestedModel,
  choices: [
    {
      finish_reason: 'stop',
      message: {
        role: 'assistant',
        content: 'Meeting summary.',
        reasoning_content: 'Separate provider reasoning.'
      }
    }
  ],
  usage: { prompt_tokens: 8, completion_tokens: 3 }
};
afterEach(() => vi.unstubAllGlobals());

test.each(mimoModels)(
  'uses %s for one bounded text call and reports terminal output and tokens',
  async (model) => {
    const mock = vi
      .fn()
      .mockResolvedValue(
        Response.json({ ...terminal, model }, { headers: { 'x-trace-id': 'trace-fixture' } })
      );
    vi.stubGlobal('fetch', mock);
    await expect(complete({ ...input, model }, 'fixture-key')).resolves.toEqual({
      answer: 'Meeting summary.',
      requestedModel: model,
      reportedModel: model,
      finishReason: 'stop',
      promptTokens: 8,
      completionTokens: 3,
      traceId: 'trace-fixture'
    });
    expect(mock).toHaveBeenCalledTimes(1);
    const [url, options] = mock.mock.calls[0]!;
    expect(url).toBe('https://api.acedata.cloud/mimo/chat/completions');
    expect(options.redirect).toBe('error');
    expect(options.headers.Authorization).toBe('Bearer fixture-key');
    expect(JSON.parse(options.body)).toEqual({
      model,
      messages: [{ role: 'user', content: input.prompt }],
      stream: false,
      max_completion_tokens: 2048,
      thinking: { type: 'disabled' }
    });
  }
);

test('requires confirmation, bounded input and a raw key before dispatch', async () => {
  const mock = vi.fn();
  vi.stubGlobal('fetch', mock);
  await expect(complete({ ...input, confirmed: false }, 'fixture-key')).rejects.toThrow('Confirm');
  await expect(complete({ ...input, prompt: '字'.repeat(8001) }, 'fixture-key')).rejects.toThrow(
    '8000'
  );
  await expect(complete(input, 'Bearer fixture-key')).rejects.toThrow('without the Bearer prefix');
  expect(mock).not.toHaveBeenCalled();
});

test('returns a length-limited result explicitly and rejects an empty completion', async () => {
  const partial = {
    ...terminal,
    usage: undefined,
    choices: [{ ...terminal.choices[0], finish_reason: 'length' }]
  };
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(partial))
    .mockResolvedValueOnce(Response.json({ ...terminal, choices: [] }));
  vi.stubGlobal('fetch', mock);
  await expect(complete(input, 'fixture-key')).resolves.toMatchObject({
    finishReason: 'length',
    promptTokens: null,
    completionTokens: null
  });
  await expect(complete(input, 'fixture-key')).rejects.toThrow('final text completion');
  expect(mock).toHaveBeenCalledTimes(2);
});

test('reports model mismatches and access failures without retrying', async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ ...terminal, model: 'unverified-model' }))
    .mockResolvedValueOnce(Response.json({ error: 'private diagnostics' }, { status: 403 }));
  vi.stubGlobal('fetch', mock);
  await expect(complete(input, 'fixture-key')).rejects.toThrow('unexpected model');
  await expect(complete(input, 'fixture-key')).rejects.toThrow('Ace Data Cloud HTTP 403');
  expect(mock).toHaveBeenCalledTimes(2);
});

test('does not retry after an ambiguous transport failure', async () => {
  const mock = vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
  vi.stubGlobal('fetch', mock);
  await expect(complete(input, 'fixture-key')).rejects.toThrow(
    'Check the original application request'
  );
  expect(mock).toHaveBeenCalledTimes(1);
});

test('enforces the supported models before dispatch', async () => {
  const mock = vi.fn();
  vi.stubGlobal('fetch', mock);
  const unsupported = 'unknown-model' as TextInput['model'];
  await expect(complete({ ...input, model: unsupported }, 'fixture-key')).rejects.toThrow(
    'Select MiMo 2.6 Pro or MiMo 2.6 Flash'
  );
  expect(mock).not.toHaveBeenCalled();
});

test('uses the public Pro default when the host omits the model', async () => {
  const mock = vi.fn().mockResolvedValue(Response.json(terminal));
  vi.stubGlobal('fetch', mock);
  await expect(
    complete({ prompt: input.prompt, confirmed: true }, 'fixture-key')
  ).resolves.toMatchObject({ requestedModel: mimoModels[0], reportedModel: mimoModels[0] });
  expect(mock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(mock.mock.calls[0]![1].body).model).toBe(mimoModels[0]);
});
