import { Metadata } from "next";
import HelpClient from "./HelpClient";

export const metadata: Metadata = {
  title: "Ayuda",
};

export default function HelpPage() {
  return <HelpClient />;
}
