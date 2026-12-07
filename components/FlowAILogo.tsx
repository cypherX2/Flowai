
import Link from "next/link";

type FlowAILogoProps = {
  href?: string;
  className?: string;
};

export default function FlowAILogo({
  href = "/",
  className = "",
}: FlowAILogoProps) {
  return (
    <Link href={href} className={`flowai-brand ${className}`}>
      <span className="flowai-brand-mark" aria-hidden="true">
        <span className="flowai-brand-top" />
        <span className="flowai-brand-bottom" />
      </span>

      <span className="flowai-brand-text">
        Flow<span>AI</span>
      </span>
    </Link>
  );
}
