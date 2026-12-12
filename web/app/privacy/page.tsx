import Privacy from "@/content/privacy.md";
import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Privacy Policy · Zetamaxx" };

export default function PrivacyPage() {
  return (
    <LegalPage>
      <Privacy />
    </LegalPage>
  );
}
