import { AttributeRoute } from "@/features/product-attributes/AttributeRoute";
import { ColorsPage } from "@/features/product-attributes/components/AttributePages";
export const metadata = { title: "رنگ‌ها" };
export default function Page() {
  return (
    <AttributeRoute>
      <ColorsPage />
    </AttributeRoute>
  );
}
