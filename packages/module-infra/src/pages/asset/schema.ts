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
