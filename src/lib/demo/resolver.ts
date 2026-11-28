/**
 * The "backend" for demo mode: given a tRPC procedure path + input, returns
 * mock data built from fixtures.ts — no network call, no database. Shared
 * by both link.ts (the browser tRPC client) and trpc-server.ts (the Server
 * Component client), so every data-fetch in the app, wherever it runs,
 * resolves through this one place.
 *
 * Mutations are universally rejected with the same FORBIDDEN shape the
 * real backend already produces for a real demo tenant (see server-v2's
 * isNotDemoTenant middleware) — every mutation call site already has an
 * onError -> toast.error(error.message) handler for exactly that error, so
 * nothing extra is needed for mutations to "just work" here.
 *
 * Queries this file doesn't explicitly recognize fall back to a generic,
 * shape-safe empty response (see `fallbackFor`) rather than crashing — the
 * trade-off is that some deep/secondary views (audit logs, cost analysis,
 * inventory-count review) show an empty state in demo mode instead of
 * fully faking that subsystem.
 */

import { TRPCClientError } from "@trpc/client";
import type { RouterOutputs } from "@/lib/trpc";
import {
  demoCategories,
  demoCurrentUser,
  demoInvoiceItems,
  demoInvoices,
  demoLocations,
  demoProductVersions,
  demoProducts,
  demoPurchaseOrderItems,
  demoPurchaseOrders,
  demoStock,
  demoStockMovements,
  demoSuppliers,
  demoTaxRates,
  demoUnitConversions,
  demoUsers,
  productDefById,
} from "./fixtures";

export class DemoReadOnlyError extends Error {
  constructor() {
    super("This is a read-only demo — changes aren't saved. Sign up to make changes for real.");
  }
}

/**
 * Builds a real TRPCClientError carrying `.data.code`, matching the shape
 * every server-component page already branches on (`error.data?.code ===
 * "NOT_FOUND"`, etc. — see e.g. products/[id]/page.tsx, count/suggested-
 * pos/page.tsx). The numeric `error.code` field is the JSON-RPC wire code,
 * which nothing in this app's error handling reads — only `.data.code`
 * (the tRPC-level string code) matters here.
 */
function demoError(code: string, message: string) {
  return new TRPCClientError(message, {
    result: { error: { code: 0, message, data: { code } } } as never,
  });
}

// ---------------------------------------------------------------------------
// Small local joiners (deliberately NOT importing anything from server-v2 at
// runtime — only its types, via RouterOutputs, which compile away to
// nothing. Keeps this file 100% self-contained with zero risk of pulling
// server-only code into the browser bundle.)
// ---------------------------------------------------------------------------

function paginate<T>(items: T[], limit: number, offset: number) {
  return {
    results: items.slice(offset, offset + limit),
    pagination: {
      total: items.length,
      limit,
      offset,
      page: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(items.length / limit) || 1,
    },
  };
}

function findTaxRate(id: string | null | undefined) {
  if (!id) return null;
  const tr = demoTaxRates.find((t) => t.id === id);
  return tr ? { id: tr.id, name: tr.name, rate: tr.rate } : null;
}

function unitConversionsFor(productId: string) {
  return demoUnitConversions.filter((uc) => uc.product_id === productId);
}

function calculatedPricesFor(productId: string) {
  const def = productDefById(productId);
  const version = demoProductVersions.find((v) => v.productId === productId);
  const conversions = unitConversionsFor(productId);
  if (!def || !version || conversions.length === 0) return null;
  return {
    cost: conversions.map((uc) => ({
      unit_name: uc.unit_name,
      price: Math.round(version.costPrice * uc.conversion_factor * 100) / 100,
    })),
    selling: null,
    baseUnitName: def.baseUnit,
  };
}

function joinProduct(p: (typeof demoProducts)[number]) {
  const category = demoCategories.find((c) => c.id === p.category_id) ?? null;
  const supplier = demoSuppliers.find((s) => s.id === p.supplier_id) ?? null;
  const version = demoProductVersions.find((v) => v.productId === p.id) ?? null;
  return {
    ...p,
    supplier: supplier ? { ...supplier } : null,
    category: category
      ? { id: category.id, name: category.name, tax_rate_id: category.tax_rate_id, is_tax_exempt: false }
      : null,
    version: version ?? null,
    unitConversions: unitConversionsFor(p.id),
    calculatedPrices: calculatedPricesFor(p.id),
  };
}

function stockStatus(qty: number, minimumStockLevel: number | null) {
  if (qty === 0) return "OUT_OF_STOCK" as const;
  if (minimumStockLevel != null && qty <= minimumStockLevel) return "LOW" as const;
  return "OK" as const;
}

function joinStock(s: (typeof demoStock)[number]) {
  const def = productDefById(s.productId!)!;
  const product = demoProducts.find((p) => p.id === s.productId)!;
  const location = demoLocations.find((l) => l.id === s.location_id)!;
  return {
    ...s,
    status: stockStatus(s.qty, s.minimumStockLevel),
    displayConversionFactor: 1,
    product: { id: product.id, name: product.name, sku: product.sku, baseUnitName: def.baseUnit },
    location: { id: location.id, name: location.name },
  };
}

// ADMIN's allowed actions per PO status (see server-v2's permissionMatrix.ts
// — the demo's one user is always ADMIN, is_unlocked is always false, so
// this trimmed table is the exact ADMIN column of that matrix).
const ADMIN_PO_ACTIONS: Record<string, string[]> = {
  DRAFT: ["view", "edit_header", "edit_items", "approve", "reject"],
  PENDING_APPROVAL: ["view", "approve", "reject"],
  APPROVED: ["view", "mark_ordered", "cancel", "unlock", "email_supplier"],
  ORDERED: ["view", "mark_received", "cancel"],
  PARTIALLY_RECEIVED: ["view", "mark_received", "cancel"],
  RECEIVED: ["view"],
  REJECTED: ["view"],
  CANCELLED: ["view"],
};

function poItemsWithProduct(poId: string) {
  return demoPurchaseOrderItems
    .filter((i) => i.purchase_order_id === poId)
    .map((i) => ({ ...i, product: joinProduct(demoProducts.find((p) => p.id === i.product_id)!) }));
}

function joinPurchaseOrderList(po: (typeof demoPurchaseOrders)[number]) {
  const supplier = demoSuppliers.find((s) => s.id === po.supplier_id) ?? null;
  const location = demoLocations.find((l) => l.id === po.destination_location_id) ?? null;
  const items = poItemsWithProduct(po.id);
  return {
    id: po.id,
    po_number: po.po_number,
    status: po.status,
    currency: po.currency,
    is_unlocked: po.is_unlocked,
    createdAt: po.createdAt,
    supplier: supplier ? { name: supplier.name } : null,
    destinationLocation: location ? { name: location.name } : null,
    itemsCount: items.length,
    total: po.total,
    allowedActions: ADMIN_PO_ACTIONS[po.status] ?? ["view"],
  };
}

function joinPurchaseOrderDetail(po: (typeof demoPurchaseOrders)[number]) {
  const supplier = demoSuppliers.find((s) => s.id === po.supplier_id) ?? null;
  const location = demoLocations.find((l) => l.id === po.destination_location_id) ?? null;
  const items = poItemsWithProduct(po.id).map((item) => ({
    ...item,
    tax: {
      isExempt: false,
      isTaxable: true,
      taxRateId: "tax-sales",
      taxRate: 8.25,
      taxRateName: "CA Sales Tax",
      taxAmount: Math.round((item.unit_price ?? 0) * item.qty * 0.0825 * 100) / 100,
    },
  }));
  return {
    ...po,
    supplier,
    destinationLocation: location,
    purchaseOrderItems: items,
    subtotal: po.subtotal,
    totalTax: po.tax_amount,
    total: po.total,
    taxableCount: items.length,
    items_count: items.length,
    allowedActions: ADMIN_PO_ACTIONS[po.status] ?? ["view"],
    auditLogs: [] as unknown[],
  };
}

function joinInvoiceList(inv: (typeof demoInvoices)[number]) {
  const location = demoLocations.find((l) => l.id === inv.location_id) ?? null;
  const supplier = demoSuppliers.find((s) => s.id === inv.matched_supplier_id) ?? null;
  return {
    id: inv.id,
    from_email: inv.from_email,
    from_name: inv.from_name,
    subject: inv.subject,
    received_at: inv.received_at,
    original_file_name: inv.original_file_name,
    invoice_number: inv.invoice_number,
    extraction_confidence: inv.extraction_confidence,
    matched_supplier_id: inv.matched_supplier_id,
    matched_purchase_order_id: inv.matched_purchase_order_id,
    status: inv.status,
    processing_error: inv.processing_error,
    reviewed_by: inv.reviewed_by,
    reviewed_at: inv.reviewed_at,
    createdAt: inv.createdAt,
    location_name: location?.name ?? null,
    supplier_name: supplier?.name ?? null,
  };
}

function joinInvoiceDetail(inv: (typeof demoInvoices)[number]) {
  const location = demoLocations.find((l) => l.id === inv.location_id) ?? null;
  const supplier = demoSuppliers.find((s) => s.id === inv.matched_supplier_id) ?? null;
  const items = demoInvoiceItems
    .filter((i) => i.invoice_id === inv.id)
    .map((i) => ({
      ...i,
      matchedProduct: i.matched_product_id ? joinProduct(demoProducts.find((p) => p.id === i.matched_product_id)!) : null,
      confirmedProduct: i.confirmed_product_id ? joinProduct(demoProducts.find((p) => p.id === i.confirmed_product_id)!) : null,
      matchedTaxRate: findTaxRate("tax-sales"),
      confirmedTaxRate: findTaxRate("tax-sales"),
      matchedPoItem: null,
    }));
  return {
    ...inv,
    items,
    location,
    matchedSupplier: supplier,
    matchedPurchaseOrder: null,
    reviewedByUser: inv.reviewed_by ? joinUser(demoUsers.find((u) => u.id === inv.reviewed_by)!) : null,
  };
}

function joinUser(u: (typeof demoUsers)[number]) {
  const location = demoLocations.find((l) => l.id === u.location_id) ?? null;
  return {
    id: u.id,
    name: u.name,
    lastName: u.last_name,
    email: u.email,
    role: u.role,
    status: u.status,
    location_id: u.location_id,
    location_name: location?.name ?? null,
    createdAt: new Date("2025-01-01T00:00:00Z"),
    updatedAt: new Date("2025-01-01T00:00:00Z"),
    deletedAt: null as Date | null,
  };
}

// ---------------------------------------------------------------------------
// Query handlers, keyed by "<router>.<procedure>"
// ---------------------------------------------------------------------------

// Input shape genuinely varies per procedure (55 of them) — each handler
// below destructures only the fields it needs off whatever comes in.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handler = (input: any) => unknown;

const emptyList = (limit = 20, offset = 0) => paginate([], limit, offset);

const queryHandlers: Record<string, Handler> = {
  "auth.current": (): RouterOutputs["auth"]["current"] => ({
    id: demoCurrentUser.id,
    name: demoCurrentUser.name,
    last_name: demoCurrentUser.last_name,
    email: demoCurrentUser.email,
    status: demoCurrentUser.status,
    location_id: demoCurrentUser.location_id,
    tenantName: "Harbor & Vine (Demo)",
    default_currency: "USD",
    role: demoCurrentUser.role,
    isDemoTenant: true,
  }),

  // --- Categories ---------------------------------------------------------
  "category.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    const filtered = demoCategories.filter((c) => !search || c.name.toLowerCase().includes(search));
    const joined = filtered.map((c) => ({ ...c, is_tax_exempt: false }));
    return paginate(joined, input?.limit ?? 10, input?.offset ?? 0);
  },
  "category.getById": (input) => {
    const c = demoCategories.find((c) => c.id === input.id);
    if (!c) throw demoError("NOT_FOUND", "Category not found");
    const productCount = demoProducts.filter((p) => p.category_id === c.id).length;
    return { ...c, is_tax_exempt: false, taxRate: findTaxRate(c.tax_rate_id), product_count: productCount };
  },
  "category.getAuditLog": () => [],
  "category.getDeleted": (input) => emptyList(input?.limit ?? 10, input?.offset ?? 0),

  // --- Locations -----------------------------------------------------------
  "location.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    const filtered = demoLocations.filter((l) => !search || l.name.toLowerCase().includes(search));
    const joined = filtered.map((l) => ({ ...l, isActive: l.active }));
    return paginate(joined, input?.limit ?? 10, input?.offset ?? 0);
  },
  "location.getById": (input) => {
    const l = demoLocations.find((l) => l.id === input.id);
    if (!l) throw demoError("NOT_FOUND", "Location not found");
    const stockRows = demoStock.filter((s) => s.location_id === l.id);
    return {
      ...l,
      defaultPurchaseTaxRate: null,
      defaultSalesTaxRate: null,
      stock_items_count: stockRows.length,
      total_quantity: stockRows.reduce((sum, s) => sum + s.qty, 0),
    };
  },
  "location.getAuditLog": () => [],
  "location.getDeleted": (input) => emptyList(input?.limit ?? 10, input?.offset ?? 0),

  // --- Suppliers -------------------------------------------------------------
  "supplier.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    const filtered = demoSuppliers.filter(
      (s) => !search || s.name.toLowerCase().includes(search) || s.contact_name.toLowerCase().includes(search)
    );
    return paginate(filtered, input?.limit ?? 10, input?.offset ?? 0);
  },
  "supplier.getById": (input) => {
    const s = demoSuppliers.find((s) => s.id === input.id);
    if (!s) throw demoError("NOT_FOUND", "Supplier not found");
    return {
      ...s,
      product_count: demoProducts.filter((p) => p.supplier_id === s.id).length,
      purchase_order_count: demoPurchaseOrders.filter((po) => po.supplier_id === s.id).length,
    };
  },
  "supplier.getAuditLog": () => [],
  "supplier.getDeleted": (input) => emptyList(input?.limit ?? 10, input?.offset ?? 0),

  // --- Products --------------------------------------------------------------
  "product.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    let filtered = demoProducts.filter(
      (p) => !search || p.name.toLowerCase().includes(search) || p.sku?.toLowerCase().includes(search)
    );
    if (input?.supplier_id === "none") filtered = filtered.filter((p) => !p.supplier_id);
    else if (input?.supplier_id) filtered = filtered.filter((p) => p.supplier_id === input.supplier_id);
    if (input?.category_id === "none") filtered = filtered.filter((p) => !p.category_id);
    else if (input?.category_id) filtered = filtered.filter((p) => p.category_id === input.category_id);
    const joined = filtered.map(joinProduct);
    // product.getAll uniquely nests its list under `products`, not the
    // `results` key every other *.getAll in this file uses.
    const { results, pagination } = paginate(joined, input?.limit ?? 10, input?.offset ?? 0);
    return { products: results, pagination };
  },
  "product.getById": (input) => {
    const p = demoProducts.find((p) => p.id === input.id);
    if (!p) throw demoError("NOT_FOUND", "Product not found");
    return joinProduct(p);
  },
  "product.getAuditLog": () => [],
  "product.getDeleted": (input) => emptyList(input?.limit ?? 10, input?.offset ?? 0),
  "product.getCostAnalysis": () => [],
  "product.getPriceHistory": () => [],

  // --- Stock -------------------------------------------------------------------
  "stock.getAll": (input) => {
    let rows = demoStock.slice();
    if (input?.location_id) rows = rows.filter((s) => s.location_id === input.location_id);
    if (input?.product_id) rows = rows.filter((s) => s.productId === input.product_id);
    if (input?.supplier_id === "none") {
      rows = rows.filter((s) => !demoProducts.find((p) => p.id === s.productId)?.supplier_id);
    } else if (input?.supplier_id) {
      rows = rows.filter((s) => demoProducts.find((p) => p.id === s.productId)?.supplier_id === input.supplier_id);
    }
    const search = input?.search?.toLowerCase();
    if (search) {
      rows = rows.filter((s) => {
        const p = demoProducts.find((p) => p.id === s.productId);
        const loc = demoLocations.find((l) => l.id === s.location_id);
        return (
          p?.name.toLowerCase().includes(search) ||
          p?.sku?.toLowerCase().includes(search) ||
          loc?.name.toLowerCase().includes(search)
        );
      });
    }
    const joined = rows.map(joinStock);
    const statusFiltered = input?.status ? joined.filter((s) => s.status === input.status) : joined;
    const limit = input?.limit ?? 10;
    const offset = input?.offset ?? 0;
    const page = statusFiltered.slice(offset, offset + limit);
    const total = joined.length;
    const low = joined.filter((s) => s.status === "LOW").length;
    const outOfStock = joined.filter((s) => s.status === "OUT_OF_STOCK").length;
    return {
      stocks: page,
      pagination: {
        total: statusFiltered.length,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(statusFiltered.length / limit) || 1,
      },
      statusCounts: { total, ok: total - low - outOfStock, low, outOfStock },
    };
  },
  "stock.getById": (input) => {
    const s = demoStock.find((s) => s.id === input.id);
    if (!s) throw demoError("NOT_FOUND", "Stock record not found");
    return joinStock(s);
  },

  // --- Tax rates -----------------------------------------------------------
  "taxRate.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    let filtered = demoTaxRates.filter((t) => !search || t.name.toLowerCase().includes(search));
    if (input?.type) filtered = filtered.filter((t) => t.type === input.type);
    return paginate(filtered, input?.limit ?? 50, input?.offset ?? 0);
  },
  "taxRate.getById": (input) => {
    const t = demoTaxRates.find((t) => t.id === input.id);
    if (!t) throw demoError("NOT_FOUND", "Tax rate not found");
    return {
      ...t,
      usage: {
        products: demoProducts.filter((p) => p.tax_rate_id === t.id).length,
        categories: demoCategories.filter((c) => c.tax_rate_id === t.id).length,
        locations: 0,
      },
    };
  },
  "taxRate.getAuditLog": () => [],
  "taxRate.getDeleted": (input) => emptyList(input?.limit ?? 10, input?.offset ?? 0),

  // --- Users -----------------------------------------------------------------
  "user.getAll": (input) => {
    const search = input?.search?.toLowerCase();
    const filtered = demoUsers.filter(
      (u) => !search || u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search)
    );
    const joined = filtered.map(joinUser);
    return paginate(joined, input?.limit ?? 20, input?.offset ?? 0);
  },
  "user.getAuditLog": () => [],
  "user.getPendingInvitations": () => [],

  // --- Stock movements -------------------------------------------------------
  "stockMovement.getAll": (input) => {
    let rows = demoStockMovements.slice();
    if (input?.product_id) rows = rows.filter((m) => m.product_id === input.product_id);
    if (input?.location_id) rows = rows.filter((m) => m.location_id === input.location_id);
    const joined = rows.map((m) => ({
      ...m,
      user: joinUser(demoUsers.find((u) => u.id === m.user_id)!),
      products: m.product_id ? demoProducts.find((p) => p.id === m.product_id) ?? null : null,
      location: m.location_id ? demoLocations.find((l) => l.id === m.location_id) ?? null : null,
    }));
    const limit = input?.limit ?? 50;
    const offset = input?.offset ?? 0;
    return {
      movements: joined.slice(offset, offset + limit),
      total: joined.length,
      pagination: { limit, offset, hasMore: offset + limit < joined.length },
    };
  },

  // --- Invoices ----------------------------------------------------------------
  "invoice.getAll": (input) => {
    let rows = demoInvoices.slice();
    if (input?.status) rows = rows.filter((i) => i.status === input.status);
    if (input?.unmatched) rows = rows.filter((i) => !i.matched_supplier_id);
    else if (input?.supplierId) rows = rows.filter((i) => i.matched_supplier_id === input.supplierId);
    if (input?.locationId) rows = rows.filter((i) => i.location_id === input.locationId);
    const joined = rows.map(joinInvoiceList);
    return paginate(joined, input?.limit ?? 20, input?.offset ?? 0);
  },
  "invoice.getById": (input) => {
    const inv = demoInvoices.find((i) => i.id === input.id);
    if (!inv) throw demoError("NOT_FOUND", "Invoice not found");
    return joinInvoiceDetail(inv);
  },
  "invoice.getStats": (input) => {
    let rows = demoInvoices.slice();
    if (input?.locationId) rows = rows.filter((i) => i.location_id === input.locationId);
    const counts: Record<string, number> = {};
    for (const i of rows) counts[i.status] = (counts[i.status] ?? 0) + 1;
    return {
      pending: counts.PENDING ?? 0,
      processing: counts.PROCESSING ?? 0,
      review: counts.REVIEW ?? 0,
      matched: counts.MATCHED ?? 0,
      confirmed: counts.CONFIRMED ?? 0,
      applied: counts.APPLIED ?? 0,
      failed: counts.FAILED ?? 0,
      rejected: counts.REJECTED ?? 0,
      pendingReview: (counts.REVIEW ?? 0) + (counts.MATCHED ?? 0),
      total: rows.length,
    };
  },
  "invoice.checkDuplicates": () => ({ duplicates: [] }),
  "invoice.getConfig": () => ({
    inboundEmailAddress: "harborandvine-demo@invoices.govantory.com",
    autoMatchEnabled: true,
    requirePoMatch: false,
    defaultLocationId: null,
    allowedSenderDomains: [],
    locationEmails: demoLocations.map((l) => ({
      id: l.id,
      name: l.name,
      emailSlug: l.id,
      emailAddress: `${l.id}@invoices.govantory.com`,
    })),
  }),
  "invoice.getSupplierGroups": () => {
    const groups = demoSuppliers
      .map((s) => {
        const invs = demoInvoices.filter((i) => i.matched_supplier_id === s.id);
        if (invs.length === 0) return null;
        return {
          supplierId: s.id,
          supplierName: s.name,
          count: invs.length,
          lastActivity: invs[0]!.received_at.toISOString(),
        };
      })
      .filter((g): g is NonNullable<typeof g> => g !== null);
    return { groups, unmatched: { count: 0, lastActivity: null } };
  },
  "invoice.getFileUrl": () => {
    throw demoError("NOT_FOUND", "No file associated with this invoice");
  },
  "invoice.suggestOpenPO": (input) => {
    const po = demoPurchaseOrders.find((po) => po.supplier_id === input.supplierId && po.status === "ORDERED");
    return { suggestion: po ? { id: po.id, po_number: po.po_number, status: po.status } : null };
  },

  // --- Purchase orders -----------------------------------------------------
  "purchaseOrder.getAll": (input) => {
    let rows = demoPurchaseOrders.slice();
    if (input?.supplier_id) rows = rows.filter((po) => po.supplier_id === input.supplier_id);
    if (input?.location_id) rows = rows.filter((po) => po.destination_location_id === input.location_id);
    if (input?.statuses?.length) rows = rows.filter((po) => input.statuses.includes(po.status));
    else if (input?.status) rows = rows.filter((po) => po.status === input.status);
    const joined = rows.map(joinPurchaseOrderList);
    return paginate(joined, input?.limit ?? 10, input?.offset ?? 0);
  },
  "purchaseOrder.getById": (input) => {
    const po = demoPurchaseOrders.find((po) => po.id === input.id);
    if (!po) throw demoError("NOT_FOUND", "Purchase order not found");
    return joinPurchaseOrderDetail(po);
  },
  "purchaseOrder.checkExisting": () => {
    // None of the fixture POs originated from a "Suggested POs" count
    // session, so this is always "no" in demo mode.
    return { exists: false, purchaseOrderId: null };
  },
  "purchaseOrder.generateEmail": (input) => {
    const po = demoPurchaseOrders.find((po) => po.id === input.id);
    const supplier = po ? demoSuppliers.find((s) => s.id === po.supplier_id) : null;
    return {
      subject: po ? `Purchase Order ${po.po_number}` : "Purchase Order",
      body: `Hi ${supplier?.contact_name ?? "there"},\n\nPlease find our order ${po?.po_number ?? ""} attached.\n\nThanks,\nHarbor & Vine (Demo)`,
    };
  },

  // --- Reports -----------------------------------------------------------------
  "report.dashboardData": (): RouterOutputs["report"]["dashboardData"] => {
    const kpiCurrency = "USD";
    const products = demoProducts.length;
    const suppliers = demoSuppliers.length;
    const orders = demoPurchaseOrders.length;
    const monthlyOrders = Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const month = d.toLocaleString("en", { month: "short", year: "numeric" });
      return { month, orders: i === 5 ? orders : Math.max(0, orders - (5 - i)) };
    });
    const catCounts = demoCategories.map((c) => ({
      name: c.name,
      value: demoStock.filter((s) => demoProducts.find((p) => p.id === s.productId)?.category_id === c.id).length,
    }));
    const catTotal = catCounts.reduce((s, c) => s + c.value, 0) || 1;
    const categoryDistribution = catCounts.map((c) => ({ ...c, percentage: Math.round((c.value / catTotal) * 100) }));
    const lowStock = demoStock.filter((s) => s.qty > 0 && s.minimumStockLevel != null && s.qty <= s.minimumStockLevel);
    const outOfStock = demoStock.filter((s) => s.qty === 0);
    const alertRow = (s: (typeof demoStock)[number]) => ({
      productName: demoProducts.find((p) => p.id === s.productId)!.name,
      qty: parseFloat(s.qty.toFixed(2)),
      minimumLevel: s.minimumStockLevel ?? 0,
      unitName: s.display_unit,
    });
    return {
      currency: kpiCurrency,
      kpis: {
        totalItems: products,
        totalItemsGrowth: 8,
        activeSuppliers: suppliers,
        activeSuppliersGrowth: 4,
        totalOrders: orders,
        totalOrdersGrowth: 12,
        orderValue: Math.round(demoStock.reduce((sum, s) => {
          const def = productDefById(s.productId!)!;
          return sum + s.qty * def.costPrice;
        }, 0) * 100) / 100,
      },
      monthlyOrders,
      categoryDistribution,
      topItems: demoProducts.slice(0, 5).map((p) => ({
        productId: p.id,
        productName: p.name,
        orderCount: 12,
        stockStatus: "in_stock" as const,
      })),
      alerts: {
        critical: outOfStock.slice(0, 5).map(alertRow),
        warning: lowStock.slice(0, 5).map(alertRow),
      },
    };
  },
  "report.inventoryValuation": (input) => {
    let stocks = demoStock.slice();
    if (input?.location_id) stocks = stocks.filter((s) => s.location_id === input.location_id);
    if (input?.category_id) stocks = stocks.filter((s) => demoProducts.find((p) => p.id === s.productId)?.category_id === input.category_id);

    let totalValue = 0;
    const byLocation = new Map<string, { location_id: string; location_name: string; item_count: number; total_value: number }>();
    const byCategory = new Map<string, { category_id: string; category_name: string; item_count: number; total_value: number }>();
    const byProduct = new Map<string, { product_id: string; product_name: string; qty: number; cost_price: number; total_value: number; item_count: number; unit_name: string | null }>();

    for (const s of stocks) {
      const def = productDefById(s.productId!)!;
      const product = demoProducts.find((p) => p.id === s.productId)!;
      const location = demoLocations.find((l) => l.id === s.location_id)!;
      const itemValue = s.qty * def.costPrice;
      totalValue += itemValue;

      const loc = byLocation.get(location.id) ?? { location_id: location.id, location_name: location.name, item_count: 0, total_value: 0 };
      loc.item_count++;
      loc.total_value += itemValue;
      byLocation.set(location.id, loc);

      const catId = product.category_id ?? "unknown";
      const catName = demoCategories.find((c) => c.id === catId)?.name ?? "Uncategorized";
      const cat = byCategory.get(catId) ?? { category_id: catId, category_name: catName, item_count: 0, total_value: 0 };
      cat.item_count++;
      cat.total_value += itemValue;
      byCategory.set(catId, cat);

      const prod = byProduct.get(product.id) ?? {
        product_id: product.id,
        product_name: product.name,
        qty: 0,
        cost_price: def.costPrice,
        total_value: 0,
        item_count: 0,
        unit_name: def.baseUnit,
      };
      prod.qty += s.qty;
      prod.total_value += itemValue;
      prod.item_count++;
      byProduct.set(product.id, prod);
    }

    const withPct = <T extends { total_value: number }>(m: Map<string, T>) =>
      Array.from(m.values())
        .map((v) => ({ ...v, percentage: totalValue > 0 ? Math.round((v.total_value / totalValue) * 1000) / 10 : 0 }))
        .sort((a, b) => b.percentage - a.percentage);

    return {
      total_items: stocks.length,
      total_value: Math.round(totalValue * 100) / 100,
      currency: "USD",
      by_location: withPct(byLocation),
      by_category: withPct(byCategory),
      by_product: withPct(byProduct),
    };
  },
  "report.lowStockReport": (input) => {
    let rows = demoStock.filter((s) => s.minimumStockLevel != null && s.qty <= s.minimumStockLevel);
    if (input?.location_id) rows = rows.filter((s) => s.location_id === input.location_id);
    const withSeverity = rows.map((s) => {
      const shortage = (s.minimumStockLevel ?? 0) - s.qty;
      const severity = shortage > (s.minimumStockLevel ?? 0) * 0.5 ? ("critical" as const) : ("warning" as const);
      return { ...joinStock(s), shortage, severity };
    });
    withSeverity.sort((a, b) => b.shortage - a.shortage);
    const limit = input?.limit ?? 100;
    const offset = input?.offset ?? 0;
    return {
      items: withSeverity.slice(offset, offset + limit),
      total: withSeverity.length,
      critical_count: withSeverity.filter((i) => i.severity === "critical").length,
      pagination: { limit, offset },
    };
  },
  "report.purchaseOrderSummary": (input) => {
    let rows = demoPurchaseOrders.slice();
    if (input?.location_id) rows = rows.filter((po) => po.destination_location_id === input.location_id);
    if (input?.supplier_id) rows = rows.filter((po) => po.supplier_id === input.supplier_id);
    if (input?.status) rows = rows.filter((po) => po.status === input.status);

    const byStatus: Record<string, number> = {};
    const bySupplier = new Map<string, { supplier_name: string; status: string; order_count: number; total_value: number }>();
    let totalValue = 0;
    for (const po of rows) {
      byStatus[po.status] = (byStatus[po.status] ?? 0) + 1;
      totalValue += po.total ?? 0;
      const supplier = demoSuppliers.find((s) => s.id === po.supplier_id);
      const key = `${supplier?.id ?? "unknown"}_${po.status}`;
      const entry = bySupplier.get(key) ?? { supplier_name: supplier?.name ?? "Unknown", status: po.status, order_count: 0, total_value: 0 };
      entry.order_count++;
      entry.total_value += po.total ?? 0;
      bySupplier.set(key, entry);
    }
    return {
      total_orders: rows.length,
      by_status: byStatus,
      by_supplier: Array.from(bySupplier.values()).map((s) => ({ ...s, total_value: Math.round(s.total_value * 100) / 100 })),
      total_value: Math.round(totalValue * 100) / 100,
      currency: "USD",
      available_currencies: ["USD"],
      excluded_count: 0,
      pagination: { limit: input?.limit ?? 100, offset: input?.offset ?? 0 },
    };
  },
  "report.supplierPerformance": (input) => {
    let rows = demoPurchaseOrders.slice();
    if (input?.location_id) rows = rows.filter((po) => po.destination_location_id === input.location_id);
    if (input?.supplier_id) rows = rows.filter((po) => po.supplier_id === input.supplier_id);

    const bySupplier = new Map<
      string,
      { supplier_name: string; total_orders: number; completed_orders: number; cancelled_orders: number; total_value: number }
    >();
    for (const po of rows) {
      const supplier = demoSuppliers.find((s) => s.id === po.supplier_id);
      const key = supplier?.id ?? "unknown";
      const entry = bySupplier.get(key) ?? {
        supplier_name: supplier?.name ?? "Unknown",
        total_orders: 0,
        completed_orders: 0,
        cancelled_orders: 0,
        total_value: 0,
      };
      entry.total_orders++;
      entry.total_value += po.total ?? 0;
      if (po.status === "RECEIVED") entry.completed_orders++;
      // No fixture PO is ever CANCELLED/REJECTED, but keep this check
      // (widened past the narrowed fixture union) for whichever status
      // string actually shows up, since po.status flows in from filters.
      if ((po.status as string) === "CANCELLED" || (po.status as string) === "REJECTED") entry.cancelled_orders++;
      bySupplier.set(key, entry);
    }
    const now = new Date();
    return {
      period: input?.period ?? "month",
      date_from: new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()).toISOString(),
      date_to: now.toISOString(),
      suppliers: Array.from(bySupplier.values()).map((s) => ({
        ...s,
        total_value: Math.round(s.total_value * 100) / 100,
        average_order_value: s.total_orders > 0 ? Math.round((s.total_value / s.total_orders) * 100) / 100 : 0,
      })),
      currency: "USD",
      available_currencies: ["USD"],
      excluded_count: 0,
      pagination: { limit: input?.limit ?? 100, offset: input?.offset ?? 0 },
    };
  },

  // --- Tenant / unit conversions ---------------------------------------------
  "tenant.getSettings": () => ({ name: "Harbor & Vine (Demo)", default_currency: "USD" }),
  "unitConversion.getByProduct": (input) => unitConversionsFor(input.product_id),

  // --- Inventory count workflow — not fully simulated in demo mode; these
  // return clean "nothing active" states so the Count section is still
  // navigable without faking a whole multi-step session machine.
  "inventoryCount.getActiveSession": () => null,
  "inventoryCount.getCountItems": () => [],
  "inventoryCount.getCountSortOrder": () => null,
  // Plain array, not a paginated {results, pagination} envelope — no
  // fixture count sessions exist, so there's nothing pending review.
  "inventoryCount.getCountsForReview": () => [],
};

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function resolveDemoOperation(opts: { path: string; type: "query" | "mutation" | "subscription"; input: unknown }): unknown {
  if (opts.type === "mutation") {
    throw new DemoReadOnlyError();
  }

  const handler = queryHandlers[opts.path];
  if (handler) {
    return handler(opts.input);
  }

  // Two procedures intentionally throw the SAME errors the real backend
  // would for "nothing here yet" rather than returning data, so the pages
  // that already handle those codes gracefully (InfoScreen fallbacks) do
  // the same thing here.
  if (opts.path === "inventoryCount.getSuggestedPOs" || opts.path === "inventoryCount.getCountReviewDetail") {
    throw demoError("BAD_REQUEST", "Not available in this demo.");
  }

  // Generic safety net for any other query procedure this file doesn't
  // explicitly know about: list-shaped paths get an empty paginated list,
  // everything else gets null. Neither crashes a consumer that handles the
  // real "no data yet" case already.
  if (opts.path.endsWith(".getAll") || opts.path.endsWith(".getDeleted")) {
    return emptyList();
  }
  return null;
}
