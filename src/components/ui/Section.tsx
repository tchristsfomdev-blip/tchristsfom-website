import { Container } from "@/components/ui/Container";

type SectionProps = {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
  id?: string;
  labelledBy?: string;
  /** Accessible name when the section has no visible heading. */
  ariaLabel?: string;
};

export function Section({
  children,
  className = "",
  containerClassName = "",
  id,
  labelledBy,
  ariaLabel,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      className={className}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
