import { Suspense } from "react";
import { AdminHome } from "@/components/admin/AdminHome";

export default function Page() {
  return (
    <Suspense>
      <AdminHome />
    </Suspense>
  );
}
