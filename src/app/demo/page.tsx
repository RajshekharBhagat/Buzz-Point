import type { Metadata } from "next";
import DemoHive from "@/components/hive/DemoHive";

export const metadata: Metadata = {
  title: "Demo hive",
  description: "A sample community: posts are cells, people are bees, and you can replay the whole day.",
};

export default function Page() {
  return (
    <div className="h-[calc(100dvh-3.5rem)]">
      <DemoHive />
    </div>
  );
}
