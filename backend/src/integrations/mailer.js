import nodemailer from "nodemailer";
import config from "../config/env.js";

const {host, port, user, password} = config.smtp;

// Without SMTP settings (allowed outside production) messages are printed instead of sent.
const transporter = host
  ? nodemailer.createTransport({host, port, secure: port === 465, auth: {user, pass: password}})
  : nodemailer.createTransport({jsonTransport: true});

export async function sendMail({to, subject, html}) {
  const info = await transporter.sendMail({from: user || "admin-panel@localhost", to, subject, html});
  if (!host) console.log("SMTP is not configured, mail not sent:", info.message);
}
