import { AttributeRoute } from "@/features/product-attributes/AttributeRoute";
import { SizesPage } from "@/features/product-attributes/components/AttributePages";
export const metadata = { title: "سایزها" };
export default function Page() {
  return (
    <AttributeRoute>
      <SizesPage />
    </AttributeRoute>
  );
}
