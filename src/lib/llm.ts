import { Ollama } from "ollama";
import { z, type ZodType } from "zod";
import { db } from "@/lib/db";

// Read env at request time so swapping OLLAMA_MODEL in .env doesn't require a code change.
function getConfig() {
  return {
    host: process.env.OLLAMA_HOST ?? "http://localhost:11434",
    model: process.env.OLLAMA_MODEL ?? "qwen2.5:7b-instruct",
  };
}

function getClient() {
  return new Ollama({ host: getConfig().host });
}

export class LlmError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = "LlmError";
  }
}

async function logCall(args: {
  endpoint: string;
  model: string;
  durationMs: number;
  request: unknown;
  response: unknown;
  error?: string;
}) {
  try {
    await db.llmCall.create({
      data: {
        endpoint: args.endpoint,
        model: args.model,
        durationMs: args.durationMs,
        request: JSON.stringify(args.request),
        response: JSON.stringify(args.response),
        error: args.error ?? null,
      },
    });
  } catch {
    // Logging must never break a request.
  }
}

export async function generateText(opts: {
  system: string;
  user: string;
  endpoint: string;
  temperature?: number;
}): Promise<string> {
  const { model } = getConfig();
  const client = getClient();
  const messages = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];
  const start = Date.now();
  try {
    const res = await client.chat({
      model,
      messages,
      stream: false,
      options: {
        temperature: opts.temperature ?? 0.7,
        num_ctx: 4096,
      },
    });
    const text = res.message?.content ?? "";
    await logCall({
      endpoint: opts.endpoint,
      model,
      durationMs: Date.now() - start,
      request: { messages, options: { temperature: opts.temperature ?? 0.7 } },
      response: { content: text },
    });
    return text;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await logCall({
      endpoint: opts.endpoint,
      model,
      durationMs: Date.now() - start,
      request: { messages },
      response: null,
      error: msg,
    });
    throw new LlmError(`Ollama text generation failed: ${msg}`, err);
  }
}

export async function generateStructured<T>(opts: {
  system: string;
  user: string;
  schema: ZodType<T>;
  endpoint: string;
  temperature?: number;
}): Promise<T> {
  const { model } = getConfig();
  const client = getClient();
  // zod 4 has built-in JSON schema generation. Ollama's `format` constrains
  // generation to match the schema — much more reliable than asking in prose.
  const jsonSchema = z.toJSONSchema(opts.schema);
  const baseMessages = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];
  const start = Date.now();

  // Try once, then retry once with stricter system instruction on parse failure.
  for (let attempt = 0; attempt < 2; attempt++) {
    const messages =
      attempt === 0
        ? baseMessages
        : [
            {
              role: "system",
              content:
                opts.system +
                "\n\nIMPORTANT: Your previous reply did not match the required JSON schema. Return ONLY valid JSON that conforms exactly to the provided schema. No prose, no markdown, no code fences.",
            },
            ...baseMessages.slice(1),
          ];
    try {
      const res = await client.chat({
        model,
        messages,
        // ollama format param accepts a JSON schema and constrains generation to it.
        format: jsonSchema as object,
        stream: false,
        options: {
          temperature: opts.temperature ?? 0.2,
          num_ctx: 4096,
        },
      });
      const raw = res.message?.content ?? "";
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        if (attempt === 1) {
          await logCall({
            endpoint: opts.endpoint,
            model,
            durationMs: Date.now() - start,
            request: { messages, format: jsonSchema },
            response: { content: raw },
            error: `JSON parse failed: ${(e as Error).message}`,
          });
          throw new LlmError(`Could not parse model output as JSON: ${raw.slice(0, 500)}`);
        }
        continue;
      }
      const validated = opts.schema.safeParse(parsed);
      if (!validated.success) {
        if (attempt === 1) {
          await logCall({
            endpoint: opts.endpoint,
            model,
            durationMs: Date.now() - start,
            request: { messages, format: jsonSchema },
            response: parsed,
            error: `Schema validation failed: ${validated.error.message}`,
          });
          throw new LlmError(
            `Model output did not match schema: ${validated.error.message}`,
          );
        }
        continue;
      }
      await logCall({
        endpoint: opts.endpoint,
        model,
        durationMs: Date.now() - start,
        request: { messages, format: jsonSchema, options: { temperature: opts.temperature ?? 0.2 } },
        response: validated.data,
      });
      return validated.data;
    } catch (err) {
      if (err instanceof LlmError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      await logCall({
        endpoint: opts.endpoint,
        model,
        durationMs: Date.now() - start,
        request: { messages, format: jsonSchema },
        response: null,
        error: msg,
      });
      throw new LlmError(`Ollama structured generation failed: ${msg}`, err);
    }
  }
  throw new LlmError("Unreachable: structured generation exhausted retries");
}

export async function checkOllama(): Promise<{
  ok: boolean;
  host: string;
  model: string;
  modelAvailable: boolean;
  error?: string;
}> {
  const { host, model } = getConfig();
  try {
    const client = getClient();
    const list = await client.list();
    const modelAvailable = list.models.some(
      (m) => m.name === model || m.model === model,
    );
    return { ok: true, host, model, modelAvailable };
  } catch (err) {
    return {
      ok: false,
      host,
      model,
      modelAvailable: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
