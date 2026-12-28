import { Suspense } from "react";
import DisasterOSApp from "@/components/DisasterOSApp";

export default function DemoPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#090B0E] text-xs text-[#8B96A5]">
          Loading DisasterOS Command Center...
        </div>
      }
    >
      <DisasterOSApp />
    </Suspense>
  );
}
