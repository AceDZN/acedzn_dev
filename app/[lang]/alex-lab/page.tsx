import { notFound } from "next/navigation";
import { AlexLab } from "./alex-lab";

export const metadata = { title: "Alex Studio", robots: { index: false } };

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <AlexLab />;
}
