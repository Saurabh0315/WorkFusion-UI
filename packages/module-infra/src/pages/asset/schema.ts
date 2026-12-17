import { z } from "zod";
import { categories } from "../../model";

// The same rules as the API's AssetService.CreateAsync. These give instant feedback; the server is the gate.
export const newAssetSchema = z.object({
  tag: z.string().trim().min(1, "Tag: enter a tag, for example LAP-0042.").max(30, "Tag: at most 30 characters."),
  name: z.string().trim().min(1, "Name: enter the asset's name.").max(200, "Name: at most 200 characters."),
  category: z.enum(categories, { error: "Category: choose one from the list." }),
  serialNumber: z.string().trim().max(100, "Serial number: at most 100 characters."),
  purchasedOn: z.string().nullable().refine((v) => Boolean(v), "Purchased on: choose a date."),
  underWarranty: z.boolean(),
  cost: z.number().nullable().refine((v) => v !== null && v >= 0, "Cost: enter 0 or more."),
});

export type NewAsset = z.infer<typeof newAssetSchema>;
// --------------------------------------------------
// Warranty validation
// --------------------------------------------------

export const warrantySchema = z.object({
  assetWarrantyId: z.number().int().positive().optional(),

  warrantyType: z.string().min(1, "Select warranty type."),

  warrantyFrom: z.string().nullable(),

  warrantyTo: z.string().nullable(),
}).superRefine((values, ctx) => {
  if (!values.warrantyFrom) {
    ctx.addIssue({
      code: "custom",
      path: ["warrantyFrom"],
      message: "Select warranty start date.",
    });
  }

  if (!values.warrantyTo) {
    ctx.addIssue({
      code: "custom",
      path: ["warrantyTo"],
      message: "Select warranty end date.",
    });
  }

  if (
    values.warrantyFrom &&
    values.warrantyTo &&
    values.warrantyTo <= values.warrantyFrom
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["warrantyTo"],
      message: "End date must be later than start date.",
    });
  }
});

// --------------------------------------------------
// Add and Edit Asset validation
// --------------------------------------------------

export const assetFormSchema = z.object({
  entityName: z.string().min(1, "Select entity."),

  category: z.string().regex(
    /^[1-9]\d*$/,
    "Select category."
  ),

  subCategory: z.string().regex(
    /^[1-9]\d*$/,
    "Select subcategory."
  ),

  name: z.string().trim().max(200),

  tag: z.string().trim()
    .min(1, "Enter asset tag.")
    .max(30, "Maximum 30 characters allowed."),

  manufacturer: z.string().regex(
    /^[1-9]\d*$/,
    "Select manufacturer."
  ),

  model: z.string().trim()
    .max(100, "Maximum 100 characters allowed.")
    .regex(/^[a-zA-Z0-9 _./-]*$/, "Invalid model."),

  serialNumber: z.string().trim()
    .max(100, "Maximum 100 characters allowed."),

  supplier: z.string().regex(
    /^[1-9]\d*$/,
    "Select supplier."
  ),

  location: z.string().trim()
    .max(150, "Maximum 150 characters allowed."),

  procurementCondition: z.string()
    .min(1, "Select procurement condition."),

  purchasedOn: z.string().nullable()
    .refine(
      (value) => Boolean(value),
      "Select purchase date."
    ),

  cost: z.number().nullable()
    .refine(
      (value) => value !== null && value > 0,
      "Asset cost must be greater than zero."
    )
    .refine(
      (value) =>
        value === null ||
        Math.abs(
          value * 100 - Math.round(value * 100)
        ) < 0.000001,
      "Maximum two decimal places allowed."
    )
    .refine(
      (value) =>
        value === null ||
        value < 10000000000000000,
      "Asset cost exceeds the allowed limit."
    ),

  imageName: z.string().nullable(),

  warranties: z.array(warrantySchema),

}).superRefine((values, ctx) => {
  const today = new Date().toISOString().split("T")[0];

  if (
    values.purchasedOn &&
    values.purchasedOn > today
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["purchasedOn"],
      message: "Purchase date cannot be in the future.",
    });
  }

  values.warranties.forEach((warranty, index) => {
    if (
      values.purchasedOn &&
      warranty.warrantyFrom &&
      warranty.warrantyFrom < values.purchasedOn
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["warranties", index, "warrantyFrom"],
        message: "Warranty cannot start before purchase date.",
      });
    }
  });
});

export type AssetFormValues = z.infer<typeof assetFormSchema>;

export type WarrantyDetails = z.infer<typeof warrantySchema>;
