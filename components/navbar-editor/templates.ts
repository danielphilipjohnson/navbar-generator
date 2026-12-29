import type { Templates } from "./types";

export const TEMPLATES: Templates = {
  simple: {
    name: "Simple Nav",
    icon: "—",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      { id: "2", label: "About", href: "/about", type: "link" },
      { id: "3", label: "Pricing", href: "/pricing", type: "link" },
      { id: "4", label: "Contact", href: "/contact", type: "link", isCta: true },
    ],
  },
  dropdown: {
    name: "Dropdown Nav",
    icon: "≡",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      {
        id: "2", label: "Products", href: "/products", type: "dropdown",
        children: [
          { id: "2-1", label: "Product A", href: "/products/a" },
          { id: "2-2", label: "Product B", href: "/products/b" },
          { id: "2-3", label: "Compare Plans", href: "/products/compare" },
        ],
      },
      { id: "3", label: "Pricing", href: "/pricing", type: "link" },
      { id: "4", label: "Book Demo", href: "/demo", type: "link", isCta: true },
    ],
  },
  mega: {
    name: "Mega Menu Nav",
    icon: "⊞",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      {
        id: "2", label: "Products", href: "/products", type: "mega",
        columns: [
          { heading: "By Product", desc: "Explore the platform", icon: "📦", links: [{ label: "Product A", href: "/products/a", desc: "Core platform", icon: "🚀" }, { label: "Product B", href: "/products/b", desc: "Advanced suite", icon: "🧩" }] },
          { heading: "Resources", desc: "Guides and comparisons", icon: "🗂️", links: [{ label: "Compare Plans", href: "/compare", desc: "See all features", icon: "⚖️" }, { label: "Docs", href: "/docs", desc: "Technical guides", icon: "📚" }] },
        ],
        featured: {
          badge: "New!",
          title: "Adaptive content",
          desc: "Explore the possibilities of adaptive content for yourself",
          ctaLabel: "Visit our demo site",
          ctaHref: "/demo",
          bg: "linear-gradient(135deg,#ec4899,#8b5cf6)",
        },
        grid: {
          heading: "Products",
          items: [
            { icon: "📝", title: "Form Builder", desc: "Forms with conditional logic", href: "/products/forms" },
            { icon: "📱", title: "Apps", desc: "No-code mobile apps", href: "/products/apps" },
            { icon: "🧮", title: "Tables", desc: "Collect and manage data", href: "/products/tables" },
            { icon: "✍️", title: "Sign", desc: "E-signatures on any device", href: "/products/sign" },
            { icon: "📄", title: "PDF Editor", desc: "Turn responses into PDFs", href: "/products/pdf" },
            { icon: "📊", title: "Reports", desc: "Analyze submissions", href: "/products/reports" },
          ],
        },
      },
      {
        id: "3", label: "Solutions", href: "/solutions", type: "mega",
        columns: [
          { heading: "By Team", desc: "Solutions for every department", icon: "👥", links: [{ label: "Engineering", href: "/solutions/eng", desc: "For dev teams", icon: "🛠️" }, { label: "Marketing", href: "/solutions/mkt", desc: "Growth tools", icon: "📈" }] },
          { heading: "By Industry", desc: "Tailored to your vertical", icon: "🏭", links: [{ label: "SaaS", href: "/solutions/saas", desc: "B2B companies", icon: "☁️" }, { label: "E-commerce", href: "/solutions/ecom", desc: "Retail brands", icon: "🛒" }] },
        ],
      },
      {
        id: "4", label: "Resources", href: "/resources", type: "dropdown",
        children: [
          { id: "4-1", label: "Blog", href: "/blog" },
          { id: "4-2", label: "Guides", href: "/guides" },
          { id: "4-3", label: "Case Studies", href: "/case-studies" },
        ],
      },
      { id: "5", label: "Pricing", href: "/pricing", type: "link" },
      { id: "6", label: "Book Demo", href: "/demo", type: "link", isCta: true },
    ],
  },
};
