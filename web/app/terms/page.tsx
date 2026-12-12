import Terms from "@/content/terms.md";
import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Terms of Service · Zetamaxx" };

export default function TermsPage() {
  return (
    <LegalPage>
      <Terms />
    </LegalPage>
  );
}
