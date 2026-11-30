import type { Metadata } from "next";
import { SheetView } from "@/features/learning/sheet-view";

export const metadata: Metadata = { title: "Planilha de anotações" };

export default function Page() {
  return <SheetView />;
}
