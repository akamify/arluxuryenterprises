export const siteInfo = {
  name: "AR CLEAN",
  supportEmail: /jeevan|purefire|slcreation/i.test(process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "") ? "" : (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || ""),
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 78704 34309",
  supportLocation: process.env.NEXT_PUBLIC_SUPPORT_LOCATION || "India",
  supportTitle: "Customer Support",
  contactTitle: "Contact AR CLEAN",
  returnsTitle: "Returns & Replacements",
  shippingTitle: "Shipping Information",
  privacyTitle: "Privacy Policy",
  termsTitle: "Terms & Conditions",
};
