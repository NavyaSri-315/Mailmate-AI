const ICON_PATHS = {
  generate: (
    <path d="m13.586 3.586-9.9 9.9a2 2 0 0 0-.493.84l-.81 2.835a.5.5 0 0 0 .617.617l2.835-.81a2 2 0 0 0 .84-.493l9.9-9.9a2.121 2.121 0 0 0-3-3Zm1.414 1.414a.621.621 0 0 1 0 .879l-.793.793-1.086-1.086.793-.793a.621.621 0 0 1 .879 0l.207.207Z" />
  ),
  summarize: (
    <path
      fillRule="evenodd"
      d="M4.5 2A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h11a1.5 1.5 0 0 0 1.5-1.5V7.621a1.5 1.5 0 0 0-.44-1.06l-4.12-4.122A1.5 1.5 0 0 0 11.378 2H4.5Zm2.25 8.5a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Zm0 3a.75.75 0 0 0 0 1.5h4.5a.75.75 0 0 0 0-1.5h-4.5Z"
      clipRule="evenodd"
    />
  ),
  improve: (
    <path
      fillRule="evenodd"
      d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z"
      clipRule="evenodd"
    />
  ),
};

export default function OperationIcon({
  operation,
  className = "h-4 w-4 shrink-0",
}) {
  const key = (operation || "").toLowerCase();
  const normalized =
    key === "summarize" || key === "improve" ? key : "generate";

  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {ICON_PATHS[normalized]}
    </svg>
  );
}
