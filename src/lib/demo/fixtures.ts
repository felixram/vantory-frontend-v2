/**
 * Static, in-memory sample data for the read-only "Try Demo" mode (see
 * ../../proxy.ts, trpc.ts, trpc-server.ts, and resolver.ts). None of this
 * ever touches a database — it's a plain fixture of a small fictional
 * restaurant group ("Harbor & Vine"), shaped to match the real schema
 * closely enough that the real page components render against it
 * unmodified.
 *
 * IDs are plain readable strings, not real UUIDs — nothing on the read
 * path validates that, and it makes this file much easier to cross-
 * reference by eye.
 */

export const DEMO_TENANT_ID = "demo-tenant";

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------

export const demoLocations = [
  {
    id: "loc-downtown",
    name: "Downtown Kitchen",
    address: "214 Market St",
    city: "San Francisco",
    state: "CA",
    postalCode: "94103",
    country: "US",
    active: true,
    tenant_id: DEMO_TENANT_ID,
    createdAt: new Date("2025-01-10T00:00:00Z"),
    updatedAt: new Date("2025-01-10T00:00:00Z"),
    deletedAt: null as Date | null,
  },
  {
    id: "loc-uptown",
    name: "Uptown Café",
    address: "88 Vine Ave",
    city: "San Francisco",
    state: "CA",
    postalCode: "94109",
    country: "US",
    active: true,
    tenant_id: DEMO_TENANT_ID,
    createdAt: new Date("2025-02-01T00:00:00Z"),
    updatedAt: new Date("2025-02-01T00:00:00Z"),
    deletedAt: null as Date | null,
  },
] as const;

// ---------------------------------------------------------------------------
// Tax rates
// ---------------------------------------------------------------------------

export const demoTaxRates = [
  { id: "tax-sales", name: "CA Sales Tax", rate: 8.25, type: "purchase" as const },
  { id: "tax-local", name: "Local Food & Bev Tax", rate: 2.5, type: "sales" as const },
  { id: "tax-none", name: "No Tax", rate: 0, type: "both" as const },
];

// ---------------------------------------------------------------------------
// Suppliers
// ---------------------------------------------------------------------------

export const demoSuppliers = [
  {
    id: "sup-freshfarms",
    name: "Fresh Farms Produce",
    contact_name: "Maria Chen",
    phone: "415-555-0101",
    email: "orders@freshfarmsproduce.example",
    supplier_type: "PRIMARY" as const,
    currency: "USD",
  },
  {
    id: "sup-golden",
    name: "Golden State Dairy",
    contact_name: "Dev Patel",
    phone: "415-555-0144",
    email: "sales@goldenstatedairy.example",
    supplier_type: "PRIMARY" as const,
    currency: "USD",
  },
  {
    id: "sup-pacific",
    name: "Pacific Meats Co.",
    contact_name: "Lena Ortiz",
    phone: "415-555-0177",
    email: "orders@pacificmeats.example",
    supplier_type: "PRIMARY" as const,
    currency: "USD",
  },
  {
    id: "sup-metro",
    name: "Metro Restaurant Supply",
    contact_name: "Chris Howard",
    phone: "415-555-0199",
    email: "support@metrorestaurantsupply.example",
    supplier_type: "SECONDARY" as const,
    currency: "USD",
  },
] as const;

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export const demoCategories = [
  { id: "cat-produce", name: "Produce", tax_rate_id: "tax-sales" },
  { id: "cat-dairy", name: "Dairy", tax_rate_id: "tax-sales" },
  { id: "cat-meat", name: "Meat & Poultry", tax_rate_id: "tax-sales" },
  { id: "cat-dry", name: "Dry Goods & Pantry", tax_rate_id: "tax-sales" },
  { id: "cat-bev", name: "Beverages", tax_rate_id: "tax-none" },
] as const;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const demoUsers = [
  {
    id: "user-admin",
    name: "Alex",
    last_name: "Rivera",
    email: "tryit@govantory.com",
    role: "ADMIN" as const,
    status: "ACTIVE" as const,
    location_id: null as string | null,
  },
  {
    id: "user-manager",
    name: "Jordan",
    last_name: "Lee",
    email: "jordan.lee@harborandvine.example",
    role: "MANAGER" as const,
    status: "ACTIVE" as const,
    location_id: "loc-downtown" as string | null,
  },
  {
    id: "user-staff",
    name: "Sam",
    last_name: "Patel",
    email: "sam.patel@harborandvine.example",
    role: "USER" as const,
    status: "ACTIVE" as const,
    location_id: "loc-uptown" as string | null,
  },
];

// The signed-in identity for the whole demo session — an ADMIN so every
// section of the nav is reachable, exactly like the real ADMIN role. Being
// read-only is enforced uniformly at the mock-mutation layer (see
// resolver.ts), not by scoping this user down.
export const demoCurrentUser = demoUsers[0];

// ---------------------------------------------------------------------------
// Products (+ versions + unit conversions)
// ---------------------------------------------------------------------------

interface DemoProductDef {
  id: string;
  name: string;
  sku: string;
  category_id: string;
  supplier_id: string;
  baseUnit: string;
  purchaseUnit: string;
  purchaseFactor: number;
  costPrice: number; // per base unit
  sellingPrice?: number;
}

const productDefs: DemoProductDef[] = [
  { id: "prod-tomato", name: "Roma Tomatoes", sku: "PRD-001", category_id: "cat-produce", supplier_id: "sup-freshfarms", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 25, costPrice: 1.2 },
  { id: "prod-lettuce", name: "Romaine Lettuce", sku: "PRD-002", category_id: "cat-produce", supplier_id: "sup-freshfarms", baseUnit: "each", purchaseUnit: "case", purchaseFactor: 24, costPrice: 1.1 },
  { id: "prod-onion", name: "Yellow Onions", sku: "PRD-003", category_id: "cat-produce", supplier_id: "sup-freshfarms", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 50, costPrice: 0.65 },
  { id: "prod-avocado", name: "Hass Avocados", sku: "PRD-004", category_id: "cat-produce", supplier_id: "sup-freshfarms", baseUnit: "each", purchaseUnit: "case", purchaseFactor: 48, costPrice: 0.9 },
  { id: "prod-milk", name: "Whole Milk", sku: "PRD-005", category_id: "cat-dairy", supplier_id: "sup-golden", baseUnit: "gallon", purchaseUnit: "case", purchaseFactor: 4, costPrice: 3.8 },
  { id: "prod-cheddar", name: "Cheddar Cheese Block", sku: "PRD-006", category_id: "cat-dairy", supplier_id: "sup-golden", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 20, costPrice: 4.5 },
  { id: "prod-eggs", name: "Large Eggs", sku: "PRD-007", category_id: "cat-dairy", supplier_id: "sup-golden", baseUnit: "dozen", purchaseUnit: "case", purchaseFactor: 15, costPrice: 2.9 },
  { id: "prod-chicken", name: "Chicken Breast", sku: "PRD-008", category_id: "cat-meat", supplier_id: "sup-pacific", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 40, costPrice: 3.2 },
  { id: "prod-beef", name: "Ground Beef 80/20", sku: "PRD-009", category_id: "cat-meat", supplier_id: "sup-pacific", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 40, costPrice: 4.1 },
  { id: "prod-bacon", name: "Applewood Bacon", sku: "PRD-010", category_id: "cat-meat", supplier_id: "sup-pacific", baseUnit: "lb", purchaseUnit: "case", purchaseFactor: 10, costPrice: 5.3 },
  { id: "prod-flour", name: "All-Purpose Flour", sku: "PRD-011", category_id: "cat-dry", supplier_id: "sup-metro", baseUnit: "lb", purchaseUnit: "bag", purchaseFactor: 25, costPrice: 0.5 },
  { id: "prod-rice", name: "Jasmine Rice", sku: "PRD-012", category_id: "cat-dry", supplier_id: "sup-metro", baseUnit: "lb", purchaseUnit: "bag", purchaseFactor: 50, costPrice: 0.7 },
  { id: "prod-oliveoil", name: "Olive Oil", sku: "PRD-013", category_id: "cat-dry", supplier_id: "sup-metro", baseUnit: "liter", purchaseUnit: "case", purchaseFactor: 6, costPrice: 8.4 },
  { id: "prod-oj", name: "Orange Juice", sku: "PRD-014", category_id: "cat-bev", supplier_id: "sup-metro", baseUnit: "gallon", purchaseUnit: "case", purchaseFactor: 4, costPrice: 4.6 },
  { id: "prod-coffee", name: "Coffee Beans (Dark Roast)", sku: "PRD-015", category_id: "cat-bev", supplier_id: "sup-metro", baseUnit: "lb", purchaseUnit: "bag", purchaseFactor: 5, costPrice: 6.9 },
];

export const demoProducts = productDefs.map((p, i) => ({
  id: p.id,
  sku: p.sku,
  name: p.name,
  category_id: p.category_id,
  supplier_id: p.supplier_id,
  tenant_id: DEMO_TENANT_ID,
  unit: [p.baseUnit, p.purchaseUnit],
  defaultUnit: p.baseUnit,
  activeVersionId: `${p.id}-v1`,
  tax_rate_id: "tax-sales",
  is_tax_exempt: false,
  createdAt: new Date(2025, 0, 1 + i),
  updatedAt: new Date(2025, 0, 1 + i),
  deletedAt: null as Date | null,
}));

export const demoProductVersions = productDefs.map((p) => ({
  id: `${p.id}-v1`,
  productId: p.id,
  versionNumber: 1,
  costPrice: p.costPrice,
  costPriceUnit: p.baseUnit,
  sellingPrice: p.sellingPrice ?? null,
  sellingPriceUnit: p.sellingPrice ? p.baseUnit : null,
  description: null as string | null,
  createdAt: new Date("2025-01-01T00:00:00Z"),
}));

export const demoUnitConversions = productDefs.flatMap((p) => [
  {
    id: `${p.id}-uc-base`,
    product_id: p.id,
    tenant_id: DEMO_TENANT_ID,
    unit_name: p.baseUnit,
    conversion_factor: 1,
    is_base_unit: true,
    is_purchasable: true,
  },
  {
    id: `${p.id}-uc-case`,
    product_id: p.id,
    tenant_id: DEMO_TENANT_ID,
    unit_name: p.purchaseUnit,
    conversion_factor: p.purchaseFactor,
    is_base_unit: false,
    is_purchasable: true,
  },
]);

export function productDefById(id: string) {
  return productDefs.find((p) => p.id === id);
}

// ---------------------------------------------------------------------------
// Stock — one row per product per location, with varied qty/min/par so the
// dashboard and stock list show a realistic mix of OK / LOW / OUT_OF_STOCK.
// ---------------------------------------------------------------------------

export const demoStock = demoLocations.flatMap((loc, locIdx) =>
  productDefs.map((p, i) => {
    const n = i + locIdx * 7;
    // A deterministic-but-varied pattern: every 5th row is low, every 11th
    // is out of stock, everything else healthy.
    const isOut = n % 11 === 0;
    const isLow = !isOut && n % 5 === 0;
    const parLevel = Math.round((p.purchaseFactor * 1.5 + i) * 10) / 10;
    const minimumStockLevel = Math.round(parLevel * 0.35 * 10) / 10;
    const qty = isOut ? 0 : isLow ? Math.round(Math.max(minimumStockLevel - 1, 0) * 10) / 10 : Math.round(parLevel * 0.8 * 10) / 10;

    return {
      id: `stock-${loc.id}-${p.id}`,
      location_id: loc.id,
      productId: p.id,
      tenant_id: DEMO_TENANT_ID,
      qty,
      minimumStockLevel,
      parLevel,
      expectedUsage: null as number | null,
      display_unit: p.baseUnit,
      createdAt: new Date("2025-03-01T00:00:00Z"),
      updatedAt: new Date("2025-03-01T00:00:00Z"),
      deletedAt: null as Date | null,
    };
  })
);

// ---------------------------------------------------------------------------
// Purchase orders (+ items) — one per supplier, spread across the status
// lifecycle so Purchase Orders list/detail/filters all have something to
// show.
// ---------------------------------------------------------------------------

const poDefs = [
  { id: "po-1001", supplier_id: "sup-freshfarms", status: "DRAFT" as const, location_id: "loc-downtown", items: ["prod-tomato", "prod-lettuce", "prod-onion"] },
  { id: "po-1002", supplier_id: "sup-golden", status: "PENDING_APPROVAL" as const, location_id: "loc-downtown", items: ["prod-milk", "prod-eggs"] },
  { id: "po-1003", supplier_id: "sup-pacific", status: "APPROVED" as const, location_id: "loc-uptown", items: ["prod-chicken", "prod-beef", "prod-bacon"] },
  { id: "po-1004", supplier_id: "sup-metro", status: "ORDERED" as const, location_id: "loc-uptown", items: ["prod-flour", "prod-rice", "prod-oliveoil"] },
  { id: "po-1005", supplier_id: "sup-freshfarms", status: "RECEIVED" as const, location_id: "loc-downtown", items: ["prod-avocado", "prod-tomato"] },
  { id: "po-1006", supplier_id: "sup-golden", status: "RECEIVED" as const, location_id: "loc-uptown", items: ["prod-cheddar", "prod-milk"] },
];

export const demoPurchaseOrders = poDefs.map((po, i) => {
  const items = po.items.map((prodId) => productDefById(prodId)!);
  const subtotal = items.reduce((sum, p) => sum + p.purchaseFactor * p.costPrice * 2, 0);
  const taxAmount = Math.round(subtotal * 0.0825 * 100) / 100;
  return {
    id: po.id,
    po_number: `PO-${1000 + i + 1}`,
    supplier_id: po.supplier_id,
    destination_location_id: po.location_id,
    tenant_id: DEMO_TENANT_ID,
    status: po.status,
    subtotal: Math.round(subtotal * 100) / 100,
    tax_amount: taxAmount,
    total: Math.round((subtotal + taxAmount) * 100) / 100,
    currency: "USD",
    is_unlocked: false,
    createdAt: new Date(2025, 9, 1 + i),
    updatedAt: new Date(2025, 9, 1 + i),
    deletedAt: null as Date | null,
    _itemProductIds: po.items,
  };
});

export const demoPurchaseOrderItems = demoPurchaseOrders.flatMap((po) =>
  po._itemProductIds.map((prodId, idx) => {
    const p = productDefById(prodId)!;
    const qty = 2;
    const receivedQty = po.status === "RECEIVED" ? qty : null;
    return {
      id: `${po.id}-item-${idx + 1}`,
      purchase_order_id: po.id,
      product_id: prodId,
      qty,
      unit_price: Math.round(p.costPrice * p.purchaseFactor * 100) / 100,
      unit_conversion_factor: p.purchaseFactor,
      received_qty: receivedQty,
      received_notes: null as string | null,
      unit: p.purchaseUnit,
      createdAt: po.createdAt,
      updatedAt: po.updatedAt,
      deletedAt: null as Date | null,
    };
  })
);

// ---------------------------------------------------------------------------
// Invoices (+ items) — spread across the processing lifecycle.
// ---------------------------------------------------------------------------

const invoiceDefs = [
  { id: "inv-2001", supplier_id: "sup-freshfarms", location_id: "loc-downtown", status: "APPLIED" as const, items: ["prod-tomato", "prod-lettuce"] },
  { id: "inv-2002", supplier_id: "sup-golden", location_id: "loc-downtown", status: "REVIEW" as const, items: ["prod-milk", "prod-eggs"] },
  { id: "inv-2003", supplier_id: "sup-pacific", location_id: "loc-uptown", status: "CONFIRMED" as const, items: ["prod-chicken", "prod-bacon"] },
  { id: "inv-2004", supplier_id: "sup-metro", location_id: "loc-uptown", status: "PENDING" as const, items: ["prod-flour"] },
  { id: "inv-2005", supplier_id: "sup-metro", location_id: "loc-downtown", status: "FAILED" as const, items: [] },
  { id: "inv-2006", supplier_id: "sup-golden", location_id: "loc-uptown", status: "REJECTED" as const, items: ["prod-cheddar"] },
];

export const demoInvoices = invoiceDefs.map((inv, i) => {
  const items = inv.items.map((id) => productDefById(id)!);
  const subtotal = items.reduce((sum, p) => sum + p.costPrice * p.purchaseFactor, 0);
  const taxAmount = Math.round(subtotal * 0.0825 * 100) / 100;
  const supplier = demoSuppliers.find((s) => s.id === inv.supplier_id)!;
  return {
    id: inv.id,
    tenant_id: DEMO_TENANT_ID,
    location_id: inv.location_id,
    from_email: `billing@${supplier.name.toLowerCase().replace(/[^a-z]+/g, "")}.example`,
    from_name: supplier.name,
    subject: `Invoice from ${supplier.name}`,
    received_at: new Date(2025, 9, 10 + i),
    original_file_url: null as string | null,
    original_file_name: `invoice-${inv.id}.pdf`,
    original_file_type: "application/pdf",
    invoice_number: `INV-${2000 + i + 1}`,
    currency: "USD",
    extraction_confidence: inv.status === "FAILED" ? null : 0.94,
    matched_supplier_id: inv.supplier_id,
    matched_purchase_order_id: null as string | null,
    status: inv.status,
    processing_error: inv.status === "FAILED" ? "Could not read the document — it looked blank or corrupted." : null,
    retry_count: inv.status === "FAILED" ? 1 : 0,
    manual_entry: false,
    reviewed_by: inv.status === "APPLIED" || inv.status === "CONFIRMED" ? "user-admin" : (null as string | null),
    reviewed_at: inv.status === "APPLIED" || inv.status === "CONFIRMED" ? new Date(2025, 9, 11 + i) : (null as Date | null),
    review_notes: null as string | null,
    subtotal: items.length ? Math.round(subtotal * 100) / 100 : null,
    tax_amount: items.length ? taxAmount : null,
    tax_rate_applied: items.length ? 8.25 : null,
    total: items.length ? Math.round((subtotal + taxAmount) * 100) / 100 : null,
    createdAt: new Date(2025, 9, 10 + i),
    updatedAt: new Date(2025, 9, 11 + i),
    deletedAt: null as Date | null,
    _itemProductIds: inv.items,
  };
});

export const demoInvoiceItems = demoInvoices.flatMap((inv) =>
  inv._itemProductIds.map((prodId, idx) => {
    const p = productDefById(prodId)!;
    const qty = 2;
    const unitPrice = Math.round(p.costPrice * p.purchaseFactor * 100) / 100;
    return {
      id: `${inv.id}-item-${idx + 1}`,
      invoice_id: inv.id,
      extracted_name: p.name,
      extracted_sku: p.sku,
      extracted_qty: qty,
      extracted_unit_price: unitPrice,
      extracted_unit: p.purchaseUnit,
      extracted_line_total: Math.round(qty * unitPrice * 100) / 100,
      is_out_of_stock: false,
      matched_product_id: prodId,
      match_confidence: 0.96,
      match_method: "sku" as const,
      has_qty_discrepancy: false,
      has_price_discrepancy: false,
      confirmed_product_id: prodId,
      confirmed_qty: qty,
      confirmed_unit_price: unitPrice,
      is_taxable: true,
      createdAt: inv.createdAt,
      updatedAt: inv.updatedAt,
    };
  })
);

// ---------------------------------------------------------------------------
// Stock movements
// ---------------------------------------------------------------------------

export const demoStockMovements = [
  { product_id: "prod-tomato", location_id: "loc-downtown", change_qty: 25, movement_type: "PO_RECEIVE" as const, reason_code: null as string | null },
  { product_id: "prod-milk", location_id: "loc-downtown", change_qty: -4, movement_type: "ADJUSTMENT" as const, reason_code: "SPOILED" as string | null },
  { product_id: "prod-chicken", location_id: "loc-uptown", change_qty: 40, movement_type: "PO_RECEIVE" as const, reason_code: null as string | null },
  { product_id: "prod-eggs", location_id: "loc-downtown", change_qty: -2, movement_type: "COUNT_ADJUSTMENT" as const, reason_code: "PHYSICAL_COUNT" as string | null },
  { product_id: "prod-rice", location_id: "loc-uptown", change_qty: 10, movement_type: "TRANSFER_IN" as const, reason_code: null as string | null },
  { product_id: "prod-rice", location_id: "loc-downtown", change_qty: -10, movement_type: "TRANSFER_OUT" as const, reason_code: null as string | null },
  { product_id: "prod-oliveoil", location_id: "loc-uptown", change_qty: 6, movement_type: "PO_RECEIVE" as const, reason_code: null as string | null },
  { product_id: "prod-beef", location_id: "loc-uptown", change_qty: -3, movement_type: "ADJUSTMENT" as const, reason_code: "DAMAGED" as string | null },
].map((m, i) => ({
  id: `move-${i + 1}`,
  tenant_id: DEMO_TENANT_ID,
  reason: null as string | null,
  user_id: "user-admin",
  createdAt: new Date(2025, 9, 5 + i),
  deletedAt: null as Date | null,
  ...m,
}));
