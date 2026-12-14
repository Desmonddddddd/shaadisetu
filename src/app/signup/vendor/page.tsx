import { redirect } from "next/navigation";

// The old page here only simulated sign-in. The real one lives at /vendor/signup.
export default function VendorSignupRedirect() {
  redirect("/vendor/signup");
}
