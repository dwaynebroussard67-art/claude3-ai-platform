import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { messages, conversations } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { addMessage, listMessages } from '@/lib/memory-store';

// Add a message to conversation
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conversationId = parseInt(id);

    if (Number.isNaN(conversationId)) {
      return NextResponse.json({ error: 'Invalid conversation id.' }, { status: 400 });
    }

    const { role, content, tokens } = await request.json();

    if (!content || !role) {
      return NextResponse.json(
        { error: 'Both role and content are required.' },
        { status: 400 }
      );
    }

    if (db) {
      const [message] = await db.insert(messages).values({
        conversationId,
        role,
        content,
        tokens,
      }).returning();

      // Update conversation timestamp
      await db
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));

      return NextResponse.json({ message });
    }

    return NextResponse.json({
      message: addMessage(conversationId, role, content, tokens ?? null),
    });
  } catch (error: any) {
    console.error('Failed to add message:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add message' },
      { status: 500 }
    );
  }
}

// Get all messages in conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conversationId = parseInt(id);

    if (Number.isNaN(conversationId)) {
      return NextResponse.json({ error: 'Invalid conversation id.' }, { status: 400 });
    }

    if (db) {
      const allMessages = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(messages.createdAt);

      return NextResponse.json({ messages: allMessages });
    }

    return NextResponse.json({ messages: listMessages(conversationId) });
  } catch (error: any) {
    console.error('Failed to fetch messages:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
