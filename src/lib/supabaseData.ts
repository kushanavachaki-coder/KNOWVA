import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type KnowvaTable =
  | 'documents'
  | 'notes'
  | 'messages'
  | 'document_chunks'
  | 'activity'
  | 'viva_sessions'
  | 'viva_responses'
  | 'revision_sessions';

export function rowData<T extends Record<string, any>>(row: any): T {
  const data = { ...(row?.data || {}) } as Record<string, any>;
  data.id = row?.id ?? data.id;
  data.userId = row?.user_id ?? data.userId;

  if (row?.created_at && data.createdAt === undefined) data.createdAt = row.created_at;
  if (row?.message_timestamp && data.timestamp === undefined) data.timestamp = row.message_timestamp;
  if (row?.activity_timestamp && data.timestamp === undefined) data.timestamp = row.activity_timestamp;
  if (row?.content !== undefined && data.text === undefined && row?.sender) data.text = row.content;
  if (row?.document_type !== undefined && data.type === undefined) data.type = row.document_type;
  if (row?.is_favorite !== undefined) data.isFavorite = row.is_favorite;

  return data as T;
}

/**
 * Fetches a user's rows and refreshes the list when Supabase Realtime reports
 * an owned-row change. RLS remains the security boundary; user_id is an
 * the refresh query is scoped to the user; delete events are not reliably filterable by user_id.
 */
export function subscribeToOwnedTable<T extends Record<string, any>>(
  table: KnowvaTable,
  userId: string,
  onRows: (rows: T[]) => void,
  onError?: (error: Error) => void,
) {
  let active = true;
  let channel: RealtimeChannel | null = null;
  let refreshQueued = false;

  const refresh = async () => {
    if (!active || refreshQueued) return;
    refreshQueued = true;
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', userId);
      if (error) throw error;
      if (active) onRows((data || []).map(row => rowData<T>(row)));
    } catch (error: any) {
      if (active) onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      refreshQueued = false;
    }
  };

  void refresh();
  channel = supabase
    .channel(`knowva-${table}-${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table,
      filter: `user_id=eq.${userId}`,
    }, () => { void refresh(); })
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onError?.(new Error(`Realtime subscription for ${table} failed (${status}).`));
      }
    });

  return () => {
    active = false;
    if (channel) void supabase.removeChannel(channel);
  };
}
