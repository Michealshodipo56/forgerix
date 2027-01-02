import { redirect } from "next/navigation";

// Account settings is the canonical working profile, avatar, and password UI.
export default function ProfilePage() {
  redirect("/settings#settings-profile");
}
