import { requireUser } from "@/lib/auth";
import { NewLibraryResourceClient } from "./new-library-client";

export const metadata = {
  title: "Tambah Resource",
};

export default async function NewLibraryResourcePage() {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  return <NewLibraryResourceClient />;
}
