import type { EcommerceEventSchema, FieldSpec } from '@/shared/types';
import { ITEM_REQUIRED_FIELDS, ITEM_RECOMMENDED_FIELDS } from './item-schema';

// Common ecommerce-level fields shared by all ecommerce events
const COMMON_ECOMMERCE_FIELDS: Record<string, FieldSpec> = {
  'ecommerce.currency': {
    required: true,
    type: 'string',
    recommendation:
      'Add currency as a 3-letter ISO code to the ecommerce object. Example: "currency": "USD"',
  },
  'ecommerce.value': {
    required: true,
    type: 'number',
    minValue: 0,
    recommendation:
      'Add value as a NUMBER to the ecommerce object (total value of the event). Example: "value": 30.03',
  },
  'ecommerce.items': {
    required: true,
    type: 'array',
    nonEmpty: true,
    recommendation:
      'items[] must be a non-empty array containing at least one item object.',
  },
};

// Item fields that apply to all ecommerce events (required + recommended)
const ALL_ITEM_FIELDS = { ...ITEM_REQUIRED_FIELDS, ...ITEM_RECOMMENDED_FIELDS };

// ─── Individual Event Schemas ─────────────────────────────────────────────────

export const VIEW_ITEM_SCHEMA: EcommerceEventSchema = {
  eventName: 'view_item',
  requiresEcommerce: true,
  fields: COMMON_ECOMMERCE_FIELDS,
  itemFields: ALL_ITEM_FIELDS,
};

export const VIEW_ITEM_LIST_SCHEMA: EcommerceEventSchema = {
  eventName: 'view_item_list',
  requiresEcommerce: true,
  fields: {
    'ecommerce.items': COMMON_ECOMMERCE_FIELDS['ecommerce.items'],
  },
  itemFields: {
    ...ITEM_REQUIRED_FIELDS,
    item_list_id: {
      required: false,
      type: 'string',
      recommendation:
        'item_list_id identifies which product list triggered this event. Example: "item_list_id": "homepage_featured"',
    },
    item_list_name: {
      required: false,
      type: 'string',
      recommendation:
        'item_list_name is the human-readable name for the product list.',
    },
    index: {
      required: false,
      type: 'number',
      recommendation:
        'index tracks the position of each item in the list (0-based). Critical for list performance analysis.',
    },
  },
};

export const ADD_TO_CART_SCHEMA: EcommerceEventSchema = {
  eventName: 'add_to_cart',
  requiresEcommerce: true,
  fields: COMMON_ECOMMERCE_FIELDS,
  itemFields: ALL_ITEM_FIELDS,
};

export const REMOVE_FROM_CART_SCHEMA: EcommerceEventSchema = {
  eventName: 'remove_from_cart',
  requiresEcommerce: true,
  fields: COMMON_ECOMMERCE_FIELDS,
  itemFields: ALL_ITEM_FIELDS,
};

export const VIEW_CART_SCHEMA: EcommerceEventSchema = {
  eventName: 'view_cart',
  requiresEcommerce: true,
  fields: COMMON_ECOMMERCE_FIELDS,
  itemFields: ALL_ITEM_FIELDS,
};

export const BEGIN_CHECKOUT_SCHEMA: EcommerceEventSchema = {
  eventName: 'begin_checkout',
  requiresEcommerce: true,
  fields: COMMON_ECOMMERCE_FIELDS,
  itemFields: ALL_ITEM_FIELDS,
};

export const ADD_SHIPPING_INFO_SCHEMA: EcommerceEventSchema = {
  eventName: 'add_shipping_info',
  requiresEcommerce: true,
  fields: {
    ...COMMON_ECOMMERCE_FIELDS,
    'ecommerce.shipping_tier': {
      required: false,
      type: 'string',
      recommendation:
        'shipping_tier identifies the selected shipping method. Example: "shipping_tier": "Ground"',
    },
  },
  itemFields: ALL_ITEM_FIELDS,
};

export const ADD_PAYMENT_INFO_SCHEMA: EcommerceEventSchema = {
  eventName: 'add_payment_info',
  requiresEcommerce: true,
  fields: {
    ...COMMON_ECOMMERCE_FIELDS,
    'ecommerce.payment_type': {
      required: false,
      type: 'string',
      recommendation:
        'payment_type identifies the payment method selected. Example: "payment_type": "Credit Card"',
    },
  },
  itemFields: ALL_ITEM_FIELDS,
};

export const PURCHASE_SCHEMA: EcommerceEventSchema = {
  eventName: 'purchase',
  requiresEcommerce: true,
  fields: {
    ...COMMON_ECOMMERCE_FIELDS,
    'ecommerce.transaction_id': {
      required: true,
      type: 'string',
      recommendation:
        'transaction_id is REQUIRED for purchase events to prevent duplicate revenue counting. Example: "transaction_id": "T_12345"',
    },
    'ecommerce.tax': {
      required: false,
      type: 'number',
      minValue: 0,
      recommendation: 'tax should be a number representing the tax amount.',
    },
    'ecommerce.shipping': {
      required: false,
      type: 'number',
      minValue: 0,
      recommendation:
        'shipping should be a number representing the shipping cost.',
    },
    'ecommerce.coupon': {
      required: false,
      type: 'string',
      recommendation: 'coupon tracks any discount code applied to the order.',
    },
  },
  itemFields: ALL_ITEM_FIELDS,
};

export const REFUND_SCHEMA: EcommerceEventSchema = {
  eventName: 'refund',
  requiresEcommerce: true,
  fields: {
    ...COMMON_ECOMMERCE_FIELDS,
    'ecommerce.transaction_id': {
      required: true,
      type: 'string',
      recommendation:
        'transaction_id is required on refund events to match the original purchase.',
    },
  },
  itemFields: ALL_ITEM_FIELDS,
};

// ─── Schema Map ───────────────────────────────────────────────────────────────

export const ECOMMERCE_SCHEMAS: Record<string, EcommerceEventSchema> = {
  view_item: VIEW_ITEM_SCHEMA,
  view_item_list: VIEW_ITEM_LIST_SCHEMA,
  add_to_cart: ADD_TO_CART_SCHEMA,
  remove_from_cart: REMOVE_FROM_CART_SCHEMA,
  view_cart: VIEW_CART_SCHEMA,
  begin_checkout: BEGIN_CHECKOUT_SCHEMA,
  add_shipping_info: ADD_SHIPPING_INFO_SCHEMA,
  add_payment_info: ADD_PAYMENT_INFO_SCHEMA,
  purchase: PURCHASE_SCHEMA,
  refund: REFUND_SCHEMA,
};
