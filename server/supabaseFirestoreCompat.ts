import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { SupabaseClient, User } from '@supabase/supabase-js';

type RequestContext = { client: SupabaseClient; user: User };
const requestContext = new AsyncLocalStorage<RequestContext>();

const tableNames: Record<string, string> = {
  chunks: 'document_chunks',
  revisionSessions: 'revision_sessions',
  vivaResponses: 'viva_responses',
  vivaSessions: 'viva_sessions',
};

const columnNames: Record<string, Record<string, string>> = {
  documents: {
    userId: 'user_id', title: 'title', type: 'document_type', content: 'content',
    pageCount: 'page_count', chunkCount: 'chunk_count', createdAt: 'created_at',
  },
  document_chunks: {
    userId: 'user_id', documentId: 'document_id', documentTitle: 'document_title',
    text: 'content', pageNumber: 'page_number', indexOrder: 'index_order', createdAt: 'created_at',
  },
  messages: {
    userId: 'user_id', sender: 'sender', text: 'content', sources: 'sources',
    isExtraInfo: 'is_extra_info', timestamp: 'message_timestamp',
  },
  notes: {
    userId: 'user_id', title: 'title', summary: 'summary', keyConcepts: 'key_concepts',
    createdAt: 'created_at', isFavorite: 'is_favorite',
  },
  activity: {
    userId: 'user_id', type: 'activity_type', description: 'description', timestamp: 'activity_timestamp',
  },
  revision_sessions: {
    userId: 'user_id', sessionId: 'session_id', materialId: 'material_id',
    materialTitle: 'material_title', startedAt: 'started_at', completedAt: 'completed_at',
    status: 'session_status',
  },
  viva_responses: {
    userId: 'user_id', sessionId: 'session_id', questionNumber: 'question_number',
    question: 'question', studentAnswer: 'student_answer', score: 'score',
    topic: 'topic', createdAt: 'created_at',
  },
  viva_sessions: {
    userId: 'user_id', documentId: 'document_id', documentTitle: 'document_title',
    startedAt: 'started_at', completedAt: 'completed_at', status: 'session_status',
    finalScore: 'final_score',
  },
};

function resolveTable(name: string) {
  return tableNames[name] || name;
}

function resolveColumn(table: string, field: string) {
  if (field === 'id') return 'id';
  return columnNames[table]?.[field] || `data->>${field}`;
}

class SupabaseDocumentSnapshot {
  constructor(public id: string, private readonly value: Record<string, any>) {}
  data() { return this.value; }
}

class SupabaseQuerySnapshot {
  constructor(public docs: SupabaseDocumentSnapshot[]) {}
  get size() { return this.docs.length; }
  get empty() { return this.docs.length === 0; }
  forEach(callback: (doc: SupabaseDocumentSnapshot) => void) { this.docs.forEach(callback); }
}

class SupabaseCollectionReference {
  constructor(private readonly table: string, private readonly client: SupabaseClient, private readonly userId: string) {}

  where(field: string, op: string, value: any) {
    return new SupabaseQueryReference(this.table, this.client, this.userId, [{ field, op, value }]);
  }

  async add(value: Record<string, any>) {
    const id = typeof value.id === 'string' && value.id ? value.id : randomUUID();
    const extraData: Record<string, any> = { ...value };
    delete extraData.id;
    delete extraData.userId;
    const row: Record<string, any> = {
      id,
      user_id: this.userId,
      data: extraData,
    };

    for (const [field, column] of Object.entries(columnNames[this.table] || {})) {
      if (field === 'userId' || value[field] === undefined) continue;
      row[column] = value[field];
      delete extraData[field];
    }

    // Keep the JSONB payload limited to fields without dedicated SQL columns.
    row.data = extraData;

    const { error } = await this.client.from(this.table).insert(row);
    if (error) throw new Error(`Supabase insert failed for ${this.table}: ${error.message}`);
    return { id };
  }
}

class SupabaseQueryReference {
  private readonly filters: Array<{ field: string; op: string; value: any }>;
  private readonly ordering: { field: string; direction: 'ASCENDING' | 'DESCENDING' } | null;
  private readonly maxResults: number | null;

  constructor(
    private readonly table: string,
    private readonly client: SupabaseClient,
    private readonly userId: string,
    filters: Array<{ field: string; op: string; value: any }>,
    ordering: { field: string; direction: 'ASCENDING' | 'DESCENDING' } | null = null,
    maxResults: number | null = null,
  ) {
    this.filters = filters;
    this.ordering = ordering;
    this.maxResults = maxResults;
  }

  where(field: string, op: string, value: any) {
    return new SupabaseQueryReference(this.table, this.client, this.userId, [...this.filters, { field, op, value }], this.ordering, this.maxResults);
  }

  orderBy(field: string, direction: 'ASCENDING' | 'DESCENDING' = 'ASCENDING') {
    return new SupabaseQueryReference(this.table, this.client, this.userId, this.filters, { field, direction }, this.maxResults);
  }

  limit(count: number) {
    return new SupabaseQueryReference(this.table, this.client, this.userId, this.filters, this.ordering, Math.max(1, Math.floor(count)));
  }

  async delete() {
    let query: any = this.client.from(this.table).delete();
    for (const filter of this.filters) {
      const column = resolveColumn(this.table, filter.field);
      const operator = filter.op === "==" ? "eq" : filter.op;
      query = query.filter(column, operator, filter.value);
    }
    query = query.eq("user_id", this.userId);
    const { error } = await query;
    if (error) throw new Error(`Supabase delete failed for ${this.table}: ${error.message}`);
  }

  async get() {
    let query: any = this.client.from(this.table).select('*');
    for (const filter of this.filters) {
      const column = resolveColumn(this.table, filter.field);
      const operator = filter.op === '==' ? 'eq' : filter.op;
      query = query.filter(column, operator, filter.value);
    }
    if (this.ordering) {
      query = query.order(resolveColumn(this.table, this.ordering.field), {
        ascending: this.ordering.direction !== 'DESCENDING',
      });
    }
    if (this.maxResults !== null) query = query.limit(this.maxResults);

    const { data, error } = await query;
    if (error) throw new Error(`Supabase query failed for ${this.table}: ${error.message}`);

    const docs = (data || []).map((row: any) => {
      const restored: Record<string, any> = { ...(row.data || {}) };
      for (const [field, column] of Object.entries(columnNames[this.table] || {})) {
        if (row[column] !== null && row[column] !== undefined) restored[field] = row[column];
      }
      restored.id = row.id;
      restored.userId = row.user_id || this.userId;
      return new SupabaseDocumentSnapshot(row.id, restored);
    });
    return new SupabaseQuerySnapshot(docs);
  }
}

export function runWithSupabaseContext<T>(context: RequestContext, callback: () => T) {
  return requestContext.run(context, callback);
}

export const db = {
  collection(name: string) {
    const context = requestContext.getStore();
    if (!context?.user?.id) throw new Error('No authenticated Supabase request context is available.');
    const table = resolveTable(name);
    return new SupabaseCollectionReference(table, context.client, context.user.id);
  },
};

/** Compatibility helper for existing route code that records server timestamps. */
export const FieldValue = {
  serverTimestamp() {
    return new Date().toISOString();
  },
};
