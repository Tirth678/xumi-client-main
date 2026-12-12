import FuzzyCritterFooter from "@/components/ui/fuzzy-critter-footer";

export default function FooterSection() {
  return (
    <FuzzyCritterFooter
      name="xumiii"
      wordmark="XUMIII"
      tagline="A tiny desk buddy, made for big little moments. Meet your personal companion from RoboCraft."
      copyright={`© ${new Date().getFullYear()} RoboCraft. All rights reserved.`}
      columns={[
        {
          title: "Discover",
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
            { label: "Sign in with Google", href: "/login" },
          ],
        },
        {
          title: "Say hello",
          links: [{ label: "Contact RoboCraft", href: "mailto:robocraftsolution@gmail.com" }],
        },
      ]}
      legal={[]}
      sound={false}
      dropLabel="Drop them again"
    />
  );
}
