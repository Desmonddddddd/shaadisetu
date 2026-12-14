import { redirect } from "next/navigation";

// The old page here only simulated sign-in. The real one lives at /account/login.
export default function LoginRedirect() {
  redirect("/account/login");
}
