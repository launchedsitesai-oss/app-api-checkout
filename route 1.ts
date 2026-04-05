import Stripe from "stripe";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return new Response(
      JSON.stringify({ error: "Stripe is not configured. Please add STRIPE_SECRET_KEY to your .env.local file." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const { plan } = await req.json();

  const priceMap: Record<string, string | undefined> = {
    starter: process.env.STRIPE_STARTER_PRICE_ID,
    business: process.env.STRIPE_BUSINESS_PRICE_ID,
    premium: process.env.STRIPE_PREMIUM_PRICE_ID,
  };

  if (!plan || !priceMap[plan]) {
    return new Response(JSON.stringify({ error: "Invalid plan selected." }), {
      status: 400, headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const origin = req.headers.get("origin") || "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{ price: priceMap[plan], quantity: 1 }],
      mode: "subscription",
      // plan passed in URL so success page knows which plan was purchased
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
      cancel_url: `${origin}/`,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200, headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("Stripe error:", err.message);
    return new Response(
      JSON.stringify({ error: "Failed to create checkout session." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
