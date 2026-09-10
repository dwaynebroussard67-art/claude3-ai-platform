import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

// claude-3-5-sonnet-20241022 (the previous hardcoded default) was retired by
// Anthropic on 2025-10-28. Default to a current model, configurable via env.
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-4-6';

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'ANTHROPIC_API_KEY is not configured. Add your Anthropic API key to the .env file and restart the server.',
        },
        { status: 500 }
      );
    }

    const { messages, system, maxTokens = 4096 } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'A non-empty messages array is required.' },
        { status: 400 }
      );
    }

    const anthropic = new Anthropic({ apiKey });

    const response = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      system,
      messages,
    });

    return NextResponse.json({
      content: response.content[0]?.type === 'text' ? response.content[0].text : '',
      usage: response.usage,
      role: response.role,
      model: response.model,
    });
  } catch (error: any) {
    console.error('Claude API error:', error);

    // Map common upstream failures to helpful client messages
    const status = error?.status || 500;
    let message = error?.message || 'Failed to communicate with Claude';

    if (status === 401) {
      message =
        'Invalid ANTHROPIC_API_KEY. Check that your API key is correct and active at console.anthropic.com.';
    } else if (status === 404) {
      message = `The configured model (${CLAUDE_MODEL}) is not available. Set CLAUDE_MODEL to a supported model (e.g. claude-sonnet-4-6).`;
    } else if (status === 429) {
      message = 'Rate limit reached. Please wait a moment and try again.';
    }

    return NextResponse.json({ error: message }, { status });
  }
}
