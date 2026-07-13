"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Input, type InputProps } from "@/components/forms/Input";

import styles from "./login/page.module.css";

/** Input wrapper adding a show/hide toggle — kept out of the shared Input
 * primitive so other call sites in the app are unaffected. */
export function AuthPasswordInput(props: InputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.passwordField}>
      <Input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className={styles.passwordToggle}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}
