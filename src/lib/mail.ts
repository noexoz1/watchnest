import "server-only";

import nodemailer from "nodemailer";
import { SITE_NAME } from "@/lib/site";

// Sends email through a Gmail account made for the site. MAIL_APP_PASSWORD is
// an "app password": it can only send and read mail, and can be withdrawn
// without changing the account's real password.
// Moving to another service later only means changing this file.

type Mail = { to: string; subject: string; text: string; html: string };

const transport = () =>
  nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.MAIL_USER?.trim(),
      // Google shows it in groups of four; the spaces aren't part of it.
      pass: process.env.MAIL_APP_PASSWORD?.replace(/\s/g, ""),
    },
    // Someone is waiting for the page: give up rather than hang.
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

/** Throws if the mail couldn't be handed over. */
export async function sendMail({ to, subject, text, html }: Mail) {
  const configured = process.env.MAIL_USER && process.env.MAIL_APP_PASSWORD;
  // On our own computer the mail can be read in the terminal instead. Addresses
  // ending in ".test" never exist; the automatic tests use them.
  if (process.env.NODE_ENV !== "production" && (!configured || to.endsWith(".test"))) {
    console.log(`[mail, not sent] ${subject}`);
    return;
  }
  if (!configured) throw new Error("MAIL_USER and MAIL_APP_PASSWORD are not set");
  await transport().sendMail({ from: { name: SITE_NAME, address: process.env.MAIL_USER!.trim() }, to, subject, text, html });
}
