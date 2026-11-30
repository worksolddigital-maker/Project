import type { Metadata } from "next";
import { CourseView } from "@/features/learning/course-view";

export const metadata: Metadata = { title: "Curso de trading" };

export default function Page() {
  return <CourseView />;
}
