import type { ButtonHTMLAttributes, Ref } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "secondary" | "ghost" | "danger";
  /** "sm" is the height of the small controls (32px), for a button that sits among them. */
  size?: "md" | "sm";
  ref?: Ref<HTMLButtonElement>;
};

const STYLES = {
  primary: "bg-text text-surface hover:bg-black border border-text",
  // A lighter call to action than `primary`, for one that sits beside content rather than ending
  // a form: blue text on a faint blue tint. The tint stays at 8% so the text keeps 4.5:1 on the
  // page; hovering darkens the edge instead of the fill.
  accent: "bg-accent/8 text-accent-ink border border-accent/30 hover:border-accent-ink",
  secondary: "bg-surface text-text border border-border hover:border-muted",
  ghost: "text-muted hover:text-text border border-transparent",
  danger: "bg-surface text-danger border border-border hover:border-danger",
};

/** The button look as a class string, for links that should look like buttons. */
export function buttonClass(variant: keyof typeof STYLES = "secondary", className = "", size: "md" | "sm" = "md"): string {
  return `inline-flex ${size === "sm" ? "h-8 px-3" : "h-10 px-4"} items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${STYLES[variant]} ${className}`;
}

export function Button({ variant = "secondary", size = "md", className = "", type = "button", ...rest }: Props) {
  return <button type={type} className={buttonClass(variant, className, size)} {...rest} />;
}
