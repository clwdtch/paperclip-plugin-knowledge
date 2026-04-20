import type { PluginSidebarProps } from "@paperclipai/plugin-sdk/ui";

function BookOpenIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}

export function KnowledgeSidebar({ context }: PluginSidebarProps) {
  const prefix = context.companyPrefix ? `/${context.companyPrefix}` : "";
  return (
    <a
      href={`${prefix}/knowledge-base`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "6px 12px",
        textDecoration: "none",
        color: "inherit",
        borderRadius: 6,
        fontSize: 14,
      }}
    >
      <BookOpenIcon /> Knowledge
    </a>
  );
}
