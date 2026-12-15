import { redirect } from "next/navigation";

// There are no paid plans and no payments, so there is nothing to sell here.
export default function MembershipRedirect() {
  redirect("/welcome");
}
