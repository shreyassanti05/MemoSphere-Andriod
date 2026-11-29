import { DetectionGroup } from '../../api/schemas/detection.schema';

/**
 * Isolated preview-only test records for Preview Mode.
 * Never used as a silent fallback when the real backend returns an error.
 */
export const PREVIEW_DETECTIONS: DetectionGroup[] = [
  {
    id: 'preview-det-1',
    source: 'email',
    summary: 'Preview record: Partnership review meeting scheduled for Friday at 11:00 AM.',
    contact: 'Ananya Mehta',
    is_test_data: true,
    detected_at: new Date().toISOString(),
    suggested_actions: [
      {
        id: 'preview-act-1',
        detection_id: 'preview-det-1',
        action_type: 'save_memory',
        title: 'Partnership Review — Friday 11:00 AM',
        description: 'Save meeting commitment with Ananya Mehta to Unified Memory.',
        proposed_payload: { memory_type: 'meeting', event_time: 'Friday, 11:00 AM' },
        status: 'pending',
        delivery_state: 'delivered',
        delivery_reason: 'Preview sample action',
        created_at: new Date().toISOString(),
      },
    ],
  },
];
