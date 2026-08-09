"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc";

const productSchema = z.object({
  sku: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  unit: z.array(z.string()),
  costPrice: z.number().optional(),
  costPriceUnit: z.string().nullable().optional(),
  sellingPrice: z.number().optional(),
  sellingPriceUnit: z.string().nullable().optional(),
  description: z.string().optional(),
  supplier_id: z.string().optional(),
  category_id: z.string().optional(),
  tax_rate_id: z.string().nullable().optional(),
  unitConversions: z
    .array(
      z.object({
        unit_name: z.string(),
        conversion_factor: z.number().positive(),
        is_base_unit: z.boolean(),
        is_purchasable: z.boolean().optional(),
      })
    )
    .optional(),
});

export type ProductFormData = z.infer<typeof productSchema>;

const defaultValues: ProductFormData = {
  sku: "",
  name: "",
  unit: [],
  costPrice: 0,
  costPriceUnit: null,
  sellingPrice: 0,
  sellingPriceUnit: null,
  description: "",
  supplier_id: "",
  category_id: "",
  tax_rate_id: null,
  unitConversions: [],
};

export function useProductForm(onCreated?: () => void) {
  const router = useRouter();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues,
  });

  const createMutation = trpc.product.create.useMutation({
    onSuccess: () => {
      toast.success("Product created!");
      form.reset(defaultValues);
      router.refresh();
      onCreated?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create product");
    },
  });

  const handleCreate = form.handleSubmit((data) => {
    if (!data.unit || data.unit.length === 0) {
      toast.error("Please select at least one unit");
      return;
    }

    createMutation.mutate({
      sku: data.sku || undefined,
      name: data.name,
      unit: data.unit,
      costPrice: data.costPrice,
      costPriceUnit: data.costPriceUnit || undefined,
      sellingPrice: data.sellingPrice,
      sellingPriceUnit: data.sellingPriceUnit || undefined,
      description: data.description,
      supplier_id: data.supplier_id || undefined,
      category_id: data.category_id || undefined,
      tax_rate_id: data.tax_rate_id || null,
      unitConversions: data.unitConversions && data.unitConversions.length > 0 ? data.unitConversions : undefined,
    });
  });

  return {
    form,
    handleCreate,
    isCreating: createMutation.isPending,
  };
}
