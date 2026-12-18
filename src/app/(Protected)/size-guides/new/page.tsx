import { permissions } from "@/features/auth/authorization/permissions";
import { AttributeRoute } from "@/features/product-attributes/AttributeRoute";
import { SizeGuideEditor } from "@/features/product-attributes/components/SizeGuideEditor";
export const metadata = { title: "راهنمای سایز جدید" };
export default function Page() {
  return (
    <AttributeRoute permission={permissions.attributesCreate}>
      <SizeGuideEditor />
    </AttributeRoute>
  );
}
