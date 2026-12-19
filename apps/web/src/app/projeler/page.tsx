import type { Metadata } from "next";
import { ProjectList } from "@/components/home/ProjectList";

export const metadata: Metadata = { title: "Projeler · MilestoneX" };

export default function ProjelerPage() {
  return <ProjectList />;
}
