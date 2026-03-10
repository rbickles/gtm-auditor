// ─── GA4 Ecommerce Events ─────────────────────────────────────────────────────

export const ECOMMERCE_EVENTS = [
  'view_item',
  'view_item_list',
  'add_to_cart',
  'remove_from_cart',
  'view_cart',
  'begin_checkout',
  'add_shipping_info',
  'add_payment_info',
  'purchase',
  'refund',
] as const;

export type EcommerceEventName = (typeof ECOMMERCE_EVENTS)[number];

// ─── GA4 Engagement Events ────────────────────────────────────────────────────

export const ENGAGEMENT_EVENTS = [
  'contact_us_form_submit',
  'generate_lead',
  'phone_click',
  'email_click',
  'social_click',
  'add_to_wishlist',
  'login',
  'sign_up',
  'search',
  'share',
  'file_download',
  'video_start',
  'video_progress',
  'video_complete',
  'page_view',
  'scroll',
  'form_submit',
  'exception',
] as const;

export type EngagementEventName = (typeof ENGAGEMENT_EVENTS)[number];

// All known auditable event names
export const ALL_AUDITABLE_EVENTS: string[] = [
  ...ECOMMERCE_EVENTS,
  ...ENGAGEMENT_EVENTS,
];

// ─── GA4 Item Fields ──────────────────────────────────────────────────────────

export const ITEM_REQUIRED_FIELDS = ['item_id', 'item_name', 'price', 'quantity'] as const;

export const ITEM_RECOMMENDED_FIELDS = [
  'item_brand',
  'item_category',
  'item_variant',
  'index',
  'item_list_id',
  'item_list_name',
  'affiliation',
  'coupon',
  'discount',
] as const;

// ─── Funnel Expectations ──────────────────────────────────────────────────────

// Events that should appear before the "key" event in a typical session
export const FUNNEL_EXPECTATIONS: Record<string, string[]> = {
  purchase: ['begin_checkout'],
  begin_checkout: [],
  add_to_cart: [],
};

// ─── Events that commonly appear on specific page types ───────────────────────

export const EXPECTED_EVENTS_BY_PAGE: Record<string, string[]> = {
  product: ['view_item'],
  category: ['view_item_list'],
  cart: ['view_cart'],
  checkout: ['begin_checkout'],
  confirmation: ['purchase'],
};

// ─── Issue Codes ──────────────────────────────────────────────────────────────

export const ISSUE_CODES = {
  MISSING_ECOMMERCE: 'MISSING_ECOMMERCE',
  MISSING_CURRENCY: 'MISSING_CURRENCY',
  MISSING_VALUE: 'MISSING_VALUE',
  MISSING_ITEMS: 'MISSING_ITEMS',
  EMPTY_ITEMS: 'EMPTY_ITEMS',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  WRONG_TYPE: 'WRONG_TYPE',
  INVALID_VALUE: 'INVALID_VALUE',
  PRICE_INCONSISTENCY: 'PRICE_INCONSISTENCY',
  ITEM_NAME_INCONSISTENCY: 'ITEM_NAME_INCONSISTENCY',
  MISSING_FUNNEL_EVENT: 'MISSING_FUNNEL_EVENT',
  ADD_TO_CART_WITHOUT_VIEW_ITEM: 'ADD_TO_CART_WITHOUT_VIEW_ITEM',
  ORPHANED_NULL_PUSH: 'ORPHANED_NULL_PUSH',
  MISSING_ITEM_ID: 'MISSING_ITEM_ID',
  MISSING_ITEM_NAME: 'MISSING_ITEM_NAME',
  MISSING_ITEM_PRICE: 'MISSING_ITEM_PRICE',
  MISSING_ITEM_QUANTITY: 'MISSING_ITEM_QUANTITY',
  MISSING_RECOMMENDED_FIELD: 'MISSING_RECOMMENDED_FIELD',
  ZERO_VALUE: 'ZERO_VALUE',
  NEGATIVE_PRICE: 'NEGATIVE_PRICE',
  DUPLICATE_TAG_ID: 'DUPLICATE_TAG_ID',
} as const;
