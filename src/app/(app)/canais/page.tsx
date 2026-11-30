import type { Metadata } from "next";
import { ChannelsView } from "@/features/learning/channels-view";

export const metadata: Metadata = { title: "Canais e lives" };

export default function Page() {
  return <ChannelsView />;
}
