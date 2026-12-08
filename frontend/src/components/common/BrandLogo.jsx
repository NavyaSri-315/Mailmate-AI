import logoImg from "../../assests/images/logo (2).png";

export default function BrandLogo({
  variant = "header",
  className = "",
  alt = "Mailmate-AI logo",
}) {
  if (variant === "header") {
    return (
      <img
        src={logoImg}
        alt={alt}
        className={`h-11 w-auto shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] sm:h-12 ${className}`.trim()}
      />
    );
  }

  return (
    <img
      src={logoImg}
      alt={alt}
      className={`mx-auto h-20 w-auto object-contain drop-shadow-[0_6px_14px_rgba(38,50,56,0.18)] ${className}`.trim()}
    />
  );
}
