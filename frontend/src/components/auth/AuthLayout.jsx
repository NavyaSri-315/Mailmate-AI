import mailmateAuthIllustration from "../../assets/images/mailmate-auth.png";
import BrandLogo from "../common/BrandLogo";

export default function AuthLayout({
  title,
  subtitle,
  titleClassName = "",
  children,
}) {
  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F4F5F9] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="flex items-center justify-center lg:col-span-7">
          <img
            src={mailmateAuthIllustration}
            alt="Person writing emails on a laptop with the Mailmate-AI assistant"
            className="h-auto w-[92%] max-w-xl object-contain [mask-image:radial-gradient(ellipse_92%_92%_at_center,black_76%,transparent_100%)] [-webkit-mask-image:radial-gradient(ellipse_92%_92%_at_center,black_76%,transparent_100%)] sm:w-[88%] lg:w-full lg:max-w-[700px]"
          />
        </div>

        <div className="flex justify-center lg:col-span-5">
          <div className="w-full max-w-md space-y-5 rounded-[2px] border border-line bg-surface p-7 shadow-xs sm:p-8">
            <div className="text-center">
              <BrandLogo variant="auth" />
              <h1
                className={`mt-4 text-2xl font-bold tracking-tight text-ink ${titleClassName}`.trim()}
              >
                {title}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
