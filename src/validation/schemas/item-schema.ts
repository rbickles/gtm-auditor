import type { FieldSpec } from '@/shared/types';

// Required fields on every GA4 item object
export const ITEM_REQUIRED_FIELDS: Record<string, FieldSpec> = {
  item_id: {
    required: true,
    type: 'string',
    recommendation:
      'Each item must have a unique item_id (SKU or product ID). Example: "item_id": "SKU_12345"',
  },
  item_name: {
    required: true,
    type: 'string',
    recommendation:
      'Each item must have an item_name matching the product display name. Example: "item_name": "Stan and Friends Tee"',
  },
  price: {
    required: true,
    type: 'number',
    minValue: 0,
    recommendation:
      'price must be a NUMBER (not a string) representing the unit price. Example: "price": 10.01',
  },
  quantity: {
    required: true,
    type: 'number',
    minValue: 1,
    recommendation:
      'quantity must be a positive integer. Example: "quantity": 1',
  },
};

// Recommended (warn if missing) fields on GA4 item objects
export const ITEM_RECOMMENDED_FIELDS: Record<string, FieldSpec> = {
  item_brand: {
    required: false,
    type: 'string',
    recommendation:
      'item_brand improves brand performance reporting. Example: "item_brand": "Google"',
  },
  item_category: {
    required: false,
    type: 'string',
    recommendation:
      'item_category enables category-level reporting in GA4. Example: "item_category": "Apparel"',
  },
  item_variant: {
    required: false,
    type: 'string',
    recommendation:
      'item_variant tracks product options like size or color. Example: "item_variant": "green"',
  },
  index: {
    required: false,
    type: 'number',
    recommendation:
      'index tracks the position of this item in a list (0-based). Useful for impression analysis.',
  },
};
