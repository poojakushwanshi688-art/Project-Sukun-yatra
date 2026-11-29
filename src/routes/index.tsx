import { createFileRoute } from "@tanstack/react-router";
import { SukunApp } from "@/components/sukun/SukunApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sukun Yatra — Your voice. Your journey. Your community." },
      { name: "description", content: "Report bus problems by voice and hear updates from fellow AMTS & BRTS passengers in Ahmedabad (demo)." },
      { property: "og:title", content: "Sukun Yatra" },
      { property: "og:description", content: "Voice-first community travel updates for Ahmedabad bus passengers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <SukunApp />;
}
