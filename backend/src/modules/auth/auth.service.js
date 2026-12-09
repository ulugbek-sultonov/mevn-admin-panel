import crypto from "node:crypto";
import bcrypt from "bcrypt";
import config from "../../config/env.js";
import HttpError from "../../common/http-error.js";
import {signAccessToken} from "../../common/access-token.js";
import {canSendMail, sendMail} from "../../integrations/mailer.js";
import User from "./user.model.js";
import Session from "./session.model.js";

const DAY = 24 * 60 * 60 * 1000;
export const REFRESH_TTL = 30 * DAY;
// A rotated token is kept this long, so presenting it again can be recognised as reuse.
const ROTATED_KEEP = 7 * DAY;
// Two tabs refreshing at the same moment both send the old token; don't treat that as theft.
const REUSE_GRACE = 10 * 1000;
const RESET_TTL = 15 * 60 * 1000;
const BCRYPT_COST = 12;

const randomToken = () => crypto.randomBytes(32).toString("base64url");
const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");

// ponytail: until phase 5 passwords went through express-validator's trim() + escape()
// before hashing. Such a hash is accepted once and replaced. Drop when every user has
// signed in (or been reset) after 2026-12.
const legacyEscape = (text) =>
  text
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\//g, "&#x2F;")
    .replace(/\\/g, "&#x5C;")
    .replace(/`/g, "&#96;");

class AuthService {
  async login({email, password}, userAgent) {
    const user = await User.findOne({email}).select("+password");
    // One message for both cases, so the response doesn't reveal which emails exist.
    const invalid = () => HttpError.UnauthorizedError("Email yoki parol noto'g'ri");
    if (!user) throw invalid();

    if (!(await bcrypt.compare(password, user.password))) {
      if (!(await bcrypt.compare(legacyEscape(password), user.password))) throw invalid();
      user.password = await bcrypt.hash(password, BCRYPT_COST);
      await user.save();
    }
    return this.#signIn(user, userAgent);
  }

  async refresh(refreshToken, userAgent) {
    const session = refreshToken && (await Session.findOne({tokenHash: sha256(refreshToken)}));
    if (!session || session.expiresAt < new Date()) throw HttpError.UnauthorizedError("Sessiya tugagan");

    if (session.rotatedAt) {
      if (Date.now() - session.rotatedAt > REUSE_GRACE) await Session.deleteMany({user: session.user});
      throw HttpError.UnauthorizedError("Sessiya tugagan");
    }

    // Claim the token atomically: of two parallel requests only one gets a new session.
    const claimed = await Session.updateOne(
      {_id: session._id, rotatedAt: null},
      {rotatedAt: new Date(), expiresAt: new Date(Date.now() + ROTATED_KEEP)}
    );
    if (!claimed.modifiedCount) throw HttpError.UnauthorizedError("Sessiya tugagan");

    const user = await User.findById(session.user);
    if (!user) throw HttpError.UnauthorizedError("Sessiya tugagan");
    return this.#signIn(user, userAgent);
  }

  async logout(refreshToken) {
    if (refreshToken) await Session.deleteOne({tokenHash: sha256(refreshToken)});
  }

  async me(userId) {
    const user = await User.findById(userId);
    if (!user) throw HttpError.UnauthorizedError();
    return user;
  }

  async forgotPassword({email}) {
    if (!canSendMail) throw new HttpError("Parolni tiklash bu serverda o'chirilgan. Administratorga murojaat qiling", 503);
    const user = await User.findOne({email});
    if (!user) return; // same 204 either way: don't reveal which emails exist

    const token = randomToken();
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + RESET_TTL);
    await user.save();

    const link = `${config.clientUrl}/recovery-account/${token}`;
    await sendMail({
      to: user.email,
      subject: "Parolni tiklash",
      html: `<p>Parolni tiklash uchun havola:</p>
<p><a href="${link}">${link}</a></p>
<p>Havola 15 daqiqa ishlaydi va faqat bir marta ishlatiladi. So'rovni siz yubormagan bo'lsangiz, xatni e'tiborsiz qoldiring.</p>`,
    });
  }

  async resetPassword({token, password}) {
    const user = await User.findOne({resetTokenHash: sha256(token), resetTokenExpires: {$gt: new Date()}});
    if (!user) throw HttpError.BadRequestError("Havola yaroqsiz yoki muddati o'tgan");

    user.password = await bcrypt.hash(password, BCRYPT_COST);
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();
    // A new password signs out every device, including one an attacker may hold.
    await Session.deleteMany({user: user._id});
  }

  /** Used by scripts/create-user.js: creates the user or replaces the password. */
  async upsertUser({email, userName, password}) {
    let user = await User.findOne({email});
    const created = !user;
    user ??= new User({email});
    user.userName = userName;
    user.password = await bcrypt.hash(password, BCRYPT_COST);
    await user.save();
    if (!created) await Session.deleteMany({user: user._id});
    return {user, created};
  }

  async #signIn(user, userAgent) {
    const refreshToken = randomToken();
    await Session.create({
      user: user._id,
      tokenHash: sha256(refreshToken),
      userAgent: userAgent?.slice(0, 300),
      expiresAt: new Date(Date.now() + REFRESH_TTL),
    });
    return {user, accessToken: signAccessToken(user._id), refreshToken};
  }
}

export default new AuthService();
