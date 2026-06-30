import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { conversations, messages } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

// Create a new conversation
export async function POST(request: NextRequest) {
  try {
    const { title } = await request.json();

    const [conversation] = await db.insert(conversations).values({
      title: title || 'New Conversation',
    }).returning();

    return NextResponse.json({ conversation });
  } catch (error: any) {
    console.error('Failed to create conversation:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create conversation' },
      { status: 500 }
    );
  }
}

// Get all conversations
export async function GET(request: NextRequest) {
  try {
    const allConversations = await db
      .select()
      .from(conversations)
      .orderBy(desc(conversations.updatedAt));

    return NextResponse.json({ conversations: allConversations });
  } catch (error: any) {
    console.error('Failed to fetch conversations:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}
