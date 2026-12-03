import type { Metadata } from "next";
import LabClient from "./LabClient";

// Linked from the footer with a Beta tag; not in the sitemap, kept out of search.
export const metadata: Metadata = {
  title: "Font Pond · Font lab",
  description: "Pick any two fonts, swap header and body, and test your own sample text.",
  robots: { index: false },
};

export default function LabPage() {
  return <LabClient />;
}
