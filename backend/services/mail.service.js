import nodemailer from "nodemailer";
import config from "../src/config/env.js";

const {host, port, user, password} = config.smtp;

class MailService {
  constructor() {
    // Without SMTP settings (local dev) messages are printed instead of sent.
    this.transporter = host
      ? nodemailer.createTransport({host, port, secure: false, auth: {user, pass: password}})
      : nodemailer.createTransport({jsonTransport: true});
  }

  async sendMail(email, subject, html) {
    const info = await this.transporter.sendMail({
      from: user || "admin-panel@localhost",
      to: email,
      subject,
      html,
    });
    if (!host) console.log("SMTP is not configured, mail not sent:", info.message);
  }

  async sendForgotPasswordMail(email, activationLink) {
    const subject = `Parolni tiklash so'rovi`;
    const html = `
      <div>
        <h1>Parolni tiklash uchun quyidagi havola ustiga bosing!</h1>
        <a href="${activationLink}">Ushbu havolani bosing</a>
        <b>Ushbu havola 15 daqiqa davomida ishlaydi</b>
      </div>`;
    await this.sendMail(email, subject, html);
  }
}

export default new MailService();
