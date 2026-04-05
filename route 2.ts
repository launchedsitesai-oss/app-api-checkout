import { NextRequest } from "next/server";
import Stripe from "stripe";
import nodemailer from "nodemailer";

export async function POST(req: NextRequest) {
  const {
    name, email, business, location, plan,
    business_type, website_goal, pages_needed,
    colors, competitors, logo, extra_features,
    notes, session_id,
  } = await req.json();

  if (!name || !email || !business || !location || !session_id) {
    return new Response(JSON.stringify({ error: "All required fields must be filled in." }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return new Response(JSON.stringify({ error: "Stripe is not configured." }), {
      status: 500, headers: { "Content-Type": "application/json" },
    });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let stripeSession;
  try {
    stripeSession = await stripe.checkout.sessions.retrieve(session_id);
  } catch {
    return new Response(JSON.stringify({ error: "Could not verify payment session." }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }

  if (stripeSession.status !== "complete" && stripeSession.payment_status !== "paid") {
    return new Response(JSON.stringify({ error: "Payment has not been completed." }), {
      status: 402, headers: { "Content-Type": "application/json" },
    });
  }

  const planLabel = plan === "starter" ? "Starter — £49/mo" : plan === "business" ? "Business — £99/mo" : plan === "premium" ? "Premium — £199/mo" : plan || "Unknown";

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

    const detailRows = `
      <tr><td class="lbl">Plan</td><td class="val">${planLabel}</td></tr>
      <tr><td class="lbl">Business</td><td class="val">${business}</td></tr>
      <tr><td class="lbl">Business Type</td><td class="val">${business_type || "—"}</td></tr>
      <tr><td class="lbl">Location</td><td class="val">${location}</td></tr>
      <tr><td class="lbl">Goal</td><td class="val">${website_goal || "—"}</td></tr>
      <tr><td class="lbl">Pages Needed</td><td class="val">${pages_needed || "—"}</td></tr>
      <tr><td class="lbl">Colours</td><td class="val">${colors || "—"}</td></tr>
      <tr><td class="lbl">Competitor Sites</td><td class="val">${competitors || "—"}</td></tr>
      <tr><td class="lbl">Has Logo</td><td class="val">${logo || "—"}</td></tr>
      <tr><td class="lbl">Extra Features</td><td class="val">${extra_features || "—"}</td></tr>
      ${notes ? `<tr><td class="lbl">Notes</td><td class="val">${notes}</td></tr>` : ""}
    `;

    await transporter.sendMail({
      from: `"LaunchSites AI" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "✅ We're building your website — LaunchSites AI",
      html: `<!DOCTYPE html><html><head><style>
        body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:0}
        .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden}
        .header{background:#0a0a0f;padding:32px 40px;text-align:center}
        .logo{color:#fff;font-size:22px;font-weight:900;letter-spacing:2px}
        .logo span{color:#7c5cfc}
        .body{padding:36px 40px}
        h2{color:#111;font-size:22px;margin-bottom:12px}
        p{color:#555;font-size:15px;line-height:1.7;margin-bottom:16px}
        .box{background:#f9f9f9;border-left:4px solid #7c5cfc;border-radius:4px;padding:20px 24px;margin:24px 0}
        table{width:100%;border-collapse:collapse}
        td{padding:7px 0;font-size:14px;vertical-align:top;border-bottom:1px solid #eee}
        .lbl{color:#999;width:150px;font-weight:700;text-transform:uppercase;font-size:11px;letter-spacing:0.5px}
        .val{color:#222}
        .footer{background:#0a0a0f;padding:20px 40px;text-align:center;color:#555;font-size:12px}
        .footer a{color:#7c5cfc;text-decoration:none}
      </style></head><body>
        <div class="wrap">
          <div class="header"><div class="logo">LaunchSites<span>AI</span></div></div>
          <div class="body">
            <h2>Hi ${name}, we're on it! 🚀</h2>
            <p>Payment confirmed. We've started building your website and you'll have a live site within <strong>24 hours</strong>.</p>
            <div class="box"><table>${detailRows}</table></div>
            <p>Our team is reviewing your brief now. If we need anything else we'll reply to this email directly.</p>
            <p style="font-size:13px;color:#999">Questions? Just reply to this email.</p>
            <p>— The LaunchSites AI Team</p>
          </div>
          <div class="footer"><p>© 2026 LaunchSites AI · <a href="mailto:${process.env.EMAIL_USER}">${process.env.EMAIL_USER}</a></p></div>
        </div>
      </body></html>`,
    });

    if (process.env.NOTIFY_EMAIL) {
      await transporter.sendMail({
        from: `"LaunchSites AI" <${process.env.EMAIL_USER}>`,
        to: process.env.NOTIFY_EMAIL,
        subject: `🆕 New Client — ${name} | ${business} (${planLabel})`,
        html: `<!DOCTYPE html><html><head><style>
          body{font-family:Arial,sans-serif;background:#f0f0f0;margin:0;padding:20px}
          .wrap{max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;border:1px solid #ddd}
          .header{background:#0a0a0f;padding:20px 32px}
          .ht{color:#7c5cfc;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase}
          .hs{color:#fff;font-size:18px;font-weight:700;margin-top:4px}
          .body{padding:28px 32px}
          table{width:100%;border-collapse:collapse}
          td{padding:9px 0;font-size:14px;vertical-align:top;border-bottom:1px solid #f0f0f0}
          .lbl{color:#999;width:150px;font-weight:700;text-transform:uppercase;font-size:11px;letter-spacing:0.5px}
          .val{color:#222}
          .footer{background:#f9f9f9;padding:16px 32px;font-size:12px;color:#999;border-top:1px solid #eee}
        </style></head><body>
          <div class="wrap">
            <div class="header">
              <div class="ht">LaunchSites AI — New Client</div>
              <div class="hs">🆕 ${name} — ${business}</div>
            </div>
            <div class="body">
              <table>
                <tr><td class="lbl">Name</td><td class="val">${name}</td></tr>
                <tr><td class="lbl">Email</td><td class="val">${email}</td></tr>
                ${detailRows}
                <tr><td class="lbl">Stripe Session</td><td class="val" style="font-size:12px;color:#999">${session_id}</td></tr>
              </table>
            </div>
            <div class="footer">Submitted ${new Date().toLocaleString("en-GB")} · LaunchSites AI</div>
          </div>
        </body></html>`,
      });
    }
  } catch (emailErr: any) {
    console.error("Email error:", emailErr.message);
  }

  return new Response(JSON.stringify({ message: "Success" }), {
    status: 200, headers: { "Content-Type": "application/json" },
  });
}
