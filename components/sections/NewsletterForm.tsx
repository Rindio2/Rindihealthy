"use client";

import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";

export function NewsletterForm() {
  const [sent, setSent] = useState(false);

  return sent ? (
    <div className="newsletter-success" role="status">
      <Check /> Đã ghi tên bạn vào Spark Mail.
    </div>
  ) : (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <label className="sr-only" htmlFor="newsletter-email">
        Email
      </label>
      <input
        id="newsletter-email"
        type="email"
        placeholder="email@cuaban.vn"
        required
      />
      <button type="submit" aria-label="Đăng ký nhận tin">
        <ArrowRight />
      </button>
    </form>
  );
}
