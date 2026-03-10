import type { EngagementEventSchema, FieldSpec } from '@/shared/types';

const OPTIONAL_STRING = (recommendation: string): FieldSpec => ({
  required: false,
  type: 'string',
  recommendation,
});

export const ENGAGEMENT_SCHEMAS: Record<string, EngagementEventSchema> = {
  contact_us_form_submit: {
    eventName: 'contact_us_form_submit',
    requiresEcommerce: false,
    fields: {
      form_id: OPTIONAL_STRING(
        'form_id helps distinguish between multiple forms on the site.'
      ),
      form_name: OPTIONAL_STRING(
        'form_name provides a human-readable label for the form submission.'
      ),
    },
  },

  generate_lead: {
    eventName: 'generate_lead',
    requiresEcommerce: false,
    fields: {
      value: {
        required: false,
        type: 'number',
        recommendation:
          'value represents the estimated monetary value of the lead.',
      },
      currency: OPTIONAL_STRING('currency should be a 3-letter ISO code.'),
    },
  },

  phone_click: {
    eventName: 'phone_click',
    requiresEcommerce: false,
    fields: {
      phone_number: OPTIONAL_STRING(
        'phone_number helps track which numbers are being clicked.'
      ),
    },
  },

  email_click: {
    eventName: 'email_click',
    requiresEcommerce: false,
    fields: {
      email_address: OPTIONAL_STRING(
        'email_address helps track which email addresses are being clicked.'
      ),
    },
  },

  social_click: {
    eventName: 'social_click',
    requiresEcommerce: false,
    fields: {
      social_network: OPTIONAL_STRING(
        'social_network identifies the platform clicked (e.g., "Facebook", "Instagram").'
      ),
    },
  },

  add_to_wishlist: {
    eventName: 'add_to_wishlist',
    requiresEcommerce: false,
    fields: {
      currency: OPTIONAL_STRING('currency should be a 3-letter ISO code.'),
      value: {
        required: false,
        type: 'number',
        recommendation: 'value represents the total value of wishlisted items.',
      },
    },
  },

  login: {
    eventName: 'login',
    requiresEcommerce: false,
    fields: {
      method: OPTIONAL_STRING(
        'method identifies the login mechanism used (e.g., "Google", "Email", "Facebook").'
      ),
    },
  },

  sign_up: {
    eventName: 'sign_up',
    requiresEcommerce: false,
    fields: {
      method: OPTIONAL_STRING(
        'method identifies the registration mechanism used.'
      ),
    },
  },

  search: {
    eventName: 'search',
    requiresEcommerce: false,
    fields: {
      search_term: {
        required: true,
        type: 'string',
        recommendation:
          'search_term is required for the search event — it is the actual query entered by the user.',
      },
    },
  },

  share: {
    eventName: 'share',
    requiresEcommerce: false,
    fields: {
      method: OPTIONAL_STRING(
        'method identifies the sharing platform (e.g., "Twitter", "Email").'
      ),
      content_type: OPTIONAL_STRING(
        'content_type identifies what was shared (e.g., "product", "article").'
      ),
      item_id: OPTIONAL_STRING(
        'item_id identifies the specific item that was shared.'
      ),
    },
  },

  file_download: {
    eventName: 'file_download',
    requiresEcommerce: false,
    fields: {
      file_name: OPTIONAL_STRING(
        'file_name identifies the downloaded file.'
      ),
      file_extension: OPTIONAL_STRING(
        'file_extension identifies the type of file downloaded.'
      ),
    },
  },

  video_start: {
    eventName: 'video_start',
    requiresEcommerce: false,
    fields: {
      video_title: OPTIONAL_STRING(
        'video_title identifies which video was started.'
      ),
      video_provider: OPTIONAL_STRING(
        'video_provider identifies the video platform (e.g., "YouTube").'
      ),
    },
  },

  video_progress: {
    eventName: 'video_progress',
    requiresEcommerce: false,
    fields: {
      video_title: OPTIONAL_STRING('video_title identifies the video.'),
      video_percent: {
        required: false,
        type: 'number',
        recommendation:
          'video_percent tracks how far through the video the user is (e.g., 25, 50, 75).',
      },
    },
  },

  video_complete: {
    eventName: 'video_complete',
    requiresEcommerce: false,
    fields: {
      video_title: OPTIONAL_STRING('video_title identifies the completed video.'),
    },
  },

  form_submit: {
    eventName: 'form_submit',
    requiresEcommerce: false,
    fields: {
      form_id: OPTIONAL_STRING('form_id identifies the form that was submitted.'),
      form_name: OPTIONAL_STRING('form_name is the human-readable form label.'),
    },
  },
};
