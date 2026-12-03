import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import SermonBrowser from "./SermonBrowser";

export const metadata: Metadata = {
  title: "Sermons",
  description: "Watch and listen to sermons by speaker, date, category and Bible reference.",
};

export default function SermonsPage() {
  return (
    <main>
      <PageHeader title="Sermons" subtitle="Watch, listen, and study the Word with us throughout the week." />
      <SermonBrowser />
    </main>
  );
}
