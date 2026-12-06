import { isDemoStall } from "@/lib/demo-stalls";

export default function DemoStallBadge({ slug, isDemo, english = false }: { slug?: string | null; isDemo?: boolean; english?: boolean }) {
  if (!isDemoStall(slug, isDemo)) return null;
  return <span style={{ display: "inline-block", inlineSize: "fit-content", padding: "2px 8px", borderRadius: 12, fontWeight: 650, fontSize: "0.75rem", color: "#563b23", background: "#f9efd9" }}>
    {english ? "Demo stall" : "بسطة تجريبية"}
  </span>;
}
