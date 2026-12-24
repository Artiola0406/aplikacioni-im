import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;
const PUSH_TTL_SECONDS = 3600;

type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  order_id?: string | null;
  channel?: string | null;
};

type DbWebhookPayload = {
  type?: string;
  table?: string;
  schema?: string;
  record?: NotificationRow | null;
};

type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
  sound: 'default';
  channelId: string;
  priority: 'high';
  ttl: number;
};

type ExpoTicket =
  | { status: 'ok'; id: string }
  | {
      status: 'error';
      message?: string;
      details?: { error?: string };
    };

type SendStats = {
  tokens: number;
  ok: number;
  errors: number;
  removed: number;
  skipped?: string;
  /** Vetëm kode gabimi: mesazhet e Expo-s përmbajnë token-in. */
  reasons?: string[];
};

function jsonResponse(body: SendStats | { error: string }, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function buildPushData(record: NotificationRow): Record<string, string> {
  const data: Record<string, string> = {
    notificationId: record.id,
    type: record.type,
  };
  if (record.order_id) {
    data.orderId = record.order_id;
  }
  const extra = record.data;
  if (extra && typeof extra === 'object') {
    const route = extra.route;
    if (typeof route === 'string' && route.trim() !== '') {
      data.route = route;
    }
  }
  return data;
}

function isDeviceNotRegistered(ticket: ExpoTicket): boolean {
  if (ticket.status !== 'error') return false;
  if (ticket.details?.error === 'DeviceNotRegistered') return true;
  const msg = ticket.message?.toLowerCase() ?? '';
  return msg.includes('devicenotregistered') || msg.includes('not a registered push notification recipient');
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'method' }, 405);
  }

  const webhookSecret = Deno.env.get('WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    return jsonResponse({ error: 'config' }, 500);
  }

  const headerSecret = req.headers.get('x-webhook-secret') ?? '';
  if (headerSecret !== webhookSecret) {
    return jsonResponse({ error: 'unauthorized' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'config' }, 500);
  }

  let payload: DbWebhookPayload;
  try {
    payload = (await req.json()) as DbWebhookPayload;
  } catch {
    return jsonResponse({ tokens: 0, ok: 0, errors: 0, removed: 0, skipped: 'bad_json' });
  }

  if (payload.type !== 'INSERT' || payload.table !== 'notifications') {
    return jsonResponse({ tokens: 0, ok: 0, errors: 0, removed: 0, skipped: 'ignored_event' });
  }

  const record = payload.record;
  if (!record?.id || !record.user_id || !record.type || !record.title || !record.body) {
    return jsonResponse({ tokens: 0, ok: 0, errors: 0, removed: 0, skipped: 'invalid_record' });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('notifications_enabled')
    .eq('id', record.user_id)
    .maybeSingle();

  if (profileError) {
    const reasons = [`profile_query:${profileError.code}`];
    const stats: SendStats = { tokens: 0, ok: 0, errors: 1, removed: 0, reasons };
    console.log(JSON.stringify(stats));
    return jsonResponse(stats);
  }

  if (profile && profile.notifications_enabled === false) {
    const stats: SendStats = { tokens: 0, ok: 0, errors: 0, removed: 0, skipped: 'notifications_disabled' };
    console.log(JSON.stringify(stats));
    return jsonResponse(stats);
  }

  const { data: tokenRows, error: tokensError } = await supabase
    .from('push_tokens')
    .select('token')
    .eq('user_id', record.user_id)
    .eq('enabled', true);

  if (tokensError) {
    const reasons = [`tokens_query:${tokensError.code}`];
    const stats: SendStats = { tokens: 0, ok: 0, errors: 1, removed: 0, reasons };
    console.log(JSON.stringify(stats));
    return jsonResponse(stats);
  }

  const tokens = (tokenRows ?? [])
    .map((row: { token: string }) => row.token)
    .filter((t: string): t is string => typeof t === 'string' && t.length > 0);

  if (tokens.length === 0) {
    const stats: SendStats = { tokens: 0, ok: 0, errors: 0, removed: 0, skipped: 'no_tokens' };
    console.log(JSON.stringify(stats));
    return jsonResponse(stats);
  }

  const channelId = (record.channel?.trim() || 'informim') as string;
  const pushData = buildPushData(record);

  const messages: ExpoMessage[] = tokens.map((token) => ({
    to: token,
    title: record.title,
    body: record.body,
    data: pushData,
    sound: 'default',
    channelId,
    priority: 'high',
    ttl: PUSH_TTL_SECONDS,
  }));

  const expoHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'Accept-Encoding': 'gzip, deflate',
  };
  const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN')?.trim();
  if (expoAccessToken) {
    expoHeaders.Authorization = `Bearer ${expoAccessToken}`;
  }

  let ok = 0;
  let errors = 0;
  let removed = 0;
  const tokensToRemove: string[] = [];
  const reasons = new Set<string>();

  for (const batch of chunk(messages, BATCH_SIZE)) {
    let tickets: ExpoTicket[] | null = null;

    try {
      const expoRes = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: expoHeaders,
        body: JSON.stringify(batch),
      });

      if (!expoRes.ok) {
        reasons.add(`expo_http_${expoRes.status}`);
        errors += batch.length;
        continue;
      }

      const body = (await expoRes.json()) as { data?: ExpoTicket[] };
      if (!Array.isArray(body.data)) {
        reasons.add('expo_bad_response');
        errors += batch.length;
        continue;
      }
      tickets = body.data;
    } catch {
      reasons.add('expo_network');
      errors += batch.length;
      continue;
    }

    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      const token = batch[i]?.to;
      if (ticket.status === 'ok') {
        ok += 1;
      } else {
        errors += 1;
        reasons.add(ticket.details?.error ?? 'expo_ticket_error');
        if (token && isDeviceNotRegistered(ticket)) {
          tokensToRemove.push(token);
        }
      }
    }
  }

  if (tokensToRemove.length > 0) {
    const unique = [...new Set(tokensToRemove)];
    const { error: deleteError } = await supabase.from('push_tokens').delete().in('token', unique);
    if (!deleteError) {
      removed = unique.length;
    } else {
      reasons.add(`token_delete:${deleteError.code}`);
    }
  }

  const stats: SendStats = { tokens: tokens.length, ok, errors, removed };
  if (reasons.size > 0) stats.reasons = [...reasons];
  console.log(JSON.stringify(stats));
  return jsonResponse(stats);
});