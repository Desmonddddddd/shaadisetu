import { COMPANY } from "@/data/company";

const LABELS = {
  legalName: "legal name of the operator",
  email: "contact email",
  phone: "contact phone number",
  address: "registered address",
};

export function CompanyDetail({ field }: { field: keyof typeof COMPANY }) {
  const value = COMPANY[field];
  if (!value) return <span>[Owner to add: {LABELS[field]}]</span>;
  if (field === "email") {
    return (
      <a href={`mailto:${value}`} className="underline underline-offset-2">
        {value}
      </a>
    );
  }
  if (field === "phone") {
    return <a href={`tel:${value.replace(/\s/g, "")}`}>{value}</a>;
  }
  return <span>{value}</span>;
}
