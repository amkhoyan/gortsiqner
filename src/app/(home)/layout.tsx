import { SiteHeader } from "@/components/redesign/site-header";
import s from "@/components/redesign/shell.module.css";

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={s.frame}>
      <SiteHeader variant="home" />
      <main>{children}</main>
    </div>
  );
}
