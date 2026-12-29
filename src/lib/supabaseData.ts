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

const rowColumns: Partial<Record<KnowvaTable, Record<string, string>>> = {
  documents: {
    title: 'title', type: 'document_type', content: 'content',
    pageCount: 'page_count', chunkCount: 'chunk_count', createdAt: 'created_at',
  },
  document_chunks: {
    documentId: 'document_id', documentTitle: 'document_title', text: 'content',
    pageNumber: 'page_number', indexOrder: 'index_order', createdAt: 'created_at',
  },
  messages: {
    sender: 'sender', text: 'content', sources: 'sources',
    isExtraInfo: 'is_extra_info', timestamp: 'message_timestamp',
  },
  notes: {
    title: 'title', summary: 'summary', keyConcepts: 'key_concepts',
    createdAt: 'created_at', isFavorite: 'is_favorite',
  },
  activity: {
    type: 'activity_type', description: 'description', timestamp: 'activity_timestamp',
  },
  revision_sessions: {
    sessionId: 'session_id', materialId: 'material_id', materialTitle: 'material_title',
    startedAt: 'started_at', completedAt: 'completed_at', status: 'session_status',
  },
  viva_responses: {
    sessionId: 'session_id', questionNumber: 'question_number', question: 'question',
    studentAnswer: 'student_answer', score: 'score', topic: 'topic', createdAt: 'created_at',
  },
  viva_sessions: {
    documentId: 'document_id', documentTitle: 'document_title', startedAt: 'started_at',
    completedAt: 'completed_at', status: 'session_status', finalScore: 'final_score',
  },
};

export function rowData<T extends Record<string, any>>(row: any, table: KnowvaTable): T {
  const data = { ...(row?.data || {}) } as Record<string, any>;
  for (const [field, column] of Object.entries(rowColumns[table] || {})) {
    if (row?.[column] !== null && row?.[column] !== undefined) data[field] = row[column];
  }
  data.id = row?.id ?? data.id;
  data.userId = row?.user_id ?? data.userId;
  return data as T;
}
export function rowExtras(table: KnowvaTable, value: Record<string, any>) {
  const extras = { ...value };
  delete extras.id;
  delete extras.userId;
  for (const field of Object.keys(rowColumns[table] || {})) delete extras[field];
  return extras;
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
      if (active) onRows((data || []).map(row => rowData<T>(row, table)));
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
