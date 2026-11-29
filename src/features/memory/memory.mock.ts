import { MemoryItem } from '../../api/schemas/memory.schema';

/**
 * Isolated preview-only test records for Preview Mode.
 * Never used as a silent fallback when the real backend returns an error.
 */
export const PREVIEW_MEMORIES: MemoryItem[] = [
  {
    id: 'preview-mem-1',
    title: 'Send UI Feedback to Vikram Nair',
    summary: 'Preview record: Vikram asked for final sprint UI feedback before Thursday 4:00 PM.',
    source: 'whatsapp',
    memory_type: 'commitment',
    contact: 'Vikram Nair (Design Lead)',
    event_time: 'Thursday, 4:00 PM',
    follow_up_status: 'pending',
    is_test_data: true,
    created_at: new Date().toISOString(),
  },
];
