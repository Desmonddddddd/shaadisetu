import { redirect } from "next/navigation";

// The old page here only simulated sign-in. The real one lives at /welcome.
export default function SignupRedirect() {
  redirect("/welcome");
}
