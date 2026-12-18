import { AttributeRoute } from "@/features/product-attributes/AttributeRoute";
import { SizeGuidesPage } from "@/features/product-attributes/components/AttributePages";
export const metadata = { title: "راهنمای سایز" };
export default function Page() {
  return (
    <AttributeRoute>
      <SizeGuidesPage />
    </AttributeRoute>
  );
}
