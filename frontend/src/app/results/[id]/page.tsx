import type { Metadata } from "next";
import { ResultDashboard } from "@/components/results/ResultDashboard";

export const metadata: Metadata = {
  title: "Your rooftop solar estimate",
  description: "Your Karnataka rooftop solar ROI estimate. Estimates only, not financial advice.",
  robots: { index: false, follow: false },
};

export default async function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResultDashboard id={id} />;
}
