import { TimezoneCookie } from "@/components/timezone-cookie";
import { Toaster } from "@/components/toaster";
import { requireUser } from "@/lib/auth";

// Every page in this group needs the signed-in owner. The proxy checks too.
export default async function PrivateLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  return (
    <Toaster>
      <TimezoneCookie />
      {children}
    </Toaster>
  );
}
