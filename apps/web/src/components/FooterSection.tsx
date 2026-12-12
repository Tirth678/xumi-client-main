import FuzzyCritterFooter, { type FooterColumn } from "@/components/ui/fuzzy-critter-footer";

const columns: FooterColumn[] = [
  {
    title: "XUMI",
    links: [
      { label: "Meet XUMI", href: "/#product" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Pre-order", href: "/preorder" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "My order", href: "/account" },
      { label: "Sign in", href: "/login" },
    ],
  },
  {
    title: "Contact",
    links: [{ label: "robocraftsolution@gmail.com", href: "mailto:robocraftsolution@gmail.com" }],
  },
];

export default function FooterSection() {
  return (
    <FuzzyCritterFooter
      wordmark="XUMIII"
      name="XUMI"
      tagline="Your personal tiny desk partner."
      columns={columns}
      legal={[]}
      copyright={`© ${new Date().getFullYear()} RoboCraft. All rights reserved.`}
      sound={false}
    />
  );
}
