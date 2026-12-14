import { redirect } from "next/navigation";

// The old page here only simulated sign-in. The real one lives at /account/signup.
export default function UserSignupRedirect() {
  redirect("/account/signup");
}
