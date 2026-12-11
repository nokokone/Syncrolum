// GET  /api/public/widget/[widgetId] — public widget config (CORS enabled)
// POST /api/public/widget/[widgetId] — visitor submits a message
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ widgetId: string }> },
): Promise<Response> {
  const { widgetId } = await params;

  const widget = await prisma.chatWidgetConfig.findUnique({
    where: { id: widgetId },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!widget) {
    return NextResponse.json(
      { error: 'Widget introuvable' },
      { status: 404, headers: corsHeaders },
    );
  }

  return NextResponse.json(
    {
      id: widget.id,
      name: widget.name,
      widgetType: widget.widgetType,
      style: widget.styleJson,
      window: widget.windowJson,
      messaging: widget.messagingJson,
      channels: widget.channelsJson,
      organization: widget.organization,
    },
    { headers: corsHeaders },
  );
}

const SubmissionBody = z.object({
  fullName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().min(5).max(30).optional().or(z.literal('')),
  message: z.string().trim().min(1).max(2000),
  channel: z.enum(['WHATSAPP', 'LIVE_CHAT', 'SMS', 'EMAIL']).default('LIVE_CHAT'),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ widgetId: string }> },
): Promise<Response> {
  const { widgetId } = await params;

  const widget = await prisma.chatWidgetConfig.findUnique({
    where: { id: widgetId },
  });

  if (!widget) {
    return NextResponse.json(
      { error: 'Widget introuvable' },
      { status: 404, headers: corsHeaders },
    );
  }

  const json = await req.json().catch(() => null);
  const parsed = SubmissionBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation échouée', details: parsed.error.format() },
      { status: 400, headers: corsHeaders },
    );
  }

  const orgId = widget.organizationId;
  const { fullName, email, phone, message, channel } = parsed.data;

  // Split name
  const parts = fullName.split(' ');
  const firstName = parts[0] || 'Visiteur';
  const lastName = parts.slice(1).join(' ') || '';

  // 1. Find or create Contact in organization
  let contact = null;
  if (email) {
    contact = await prisma.contact.findFirst({
      where: { organizationId: orgId, email },
    });
  }
  if (!contact && phone) {
    contact = await prisma.contact.findFirst({
      where: { organizationId: orgId, phone },
    });
  }

  if (!contact) {
    contact = await prisma.contact.create({
      data: {
        organizationId: orgId,
        firstName,
        lastName,
        email: email || null,
        phone: phone || null,
        source: 'CHAT_WIDGET',
        tags: ['Lead Webchat'],
      },
    });
  }

  // 2. Find or create Conversation Thread
  let thread = await prisma.conversationThread.findFirst({
    where: { organizationId: orgId, contactId: contact.id },
  });

  if (!thread) {
    thread = await prisma.conversationThread.create({
      data: {
        organizationId: orgId,
        contactId: contact.id,
        lastChannel: channel === 'WHATSAPP' ? 'WHATSAPP' : channel === 'SMS' ? 'SMS' : 'CHAT',
        lastMessagePreview: message.slice(0, 100),
        status: 'OPEN',
        lastMessageAt: new Date(),
        unreadCount: 1,
      },
    });
  } else {
    await prisma.conversationThread.update({
      where: { id: thread.id },
      data: {
        lastMessageAt: new Date(),
        lastMessagePreview: message.slice(0, 100),
        lastChannel: channel === 'WHATSAPP' ? 'WHATSAPP' : channel === 'SMS' ? 'SMS' : 'CHAT',
        unreadCount: { increment: 1 },
        status: 'OPEN',
      },
    });
  }

  // 3. Create Conversation Message
  const convMessage = await prisma.conversationMessage.create({
    data: {
      organizationId: orgId,
      threadId: thread.id,
      contactId: contact.id,
      direction: 'INBOUND',
      channel: channel === 'WHATSAPP' ? 'WHATSAPP' : channel === 'SMS' ? 'SMS' : 'CHAT',
      body: message,
      fromAddress: phone || email || fullName,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      messageId: convMessage.id,
      threadId: thread.id,
      contactId: contact.id,
    },
    { headers: corsHeaders, status: 201 },
  );
}
