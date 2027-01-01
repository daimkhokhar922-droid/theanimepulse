import type { Metadata } from "next";
import AccountPanel from "@/components/AccountPanel";
import SiteFrame from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Your Account",
  description: "Create or sign in to your The Movies Club account.",
};

export default function AccountPage() {
  return (
    <SiteFrame>
      <AccountPanel />
    </SiteFrame>
  );
}