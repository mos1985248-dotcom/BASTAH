type GuideLink = { href: string; label: string };
type GuideReply = { text: string; links: GuideLink[] };

const link = (href: string, label: string) => ({ href, label });
const shops = link("/en/marketplace?view=stores", "Explore the souk");
const help = link("/en/faq", "Shopping help");
const shipping = link("/en/shipping-policy", "Delivery and pickup");

export const englishShoppingPrompts = [
  "Where can I find Saudi gifts?",
  "Can I pick up an order?",
  "How does delivery work?",
] as const;

export function englishShoppingGuide(message: string): GuideReply {
  const question = message.toLowerCase().replace(/[’']/g, "");
  if (/\b(international(?:ly)?|abroad|overseas|outside (?:saudi|the kingdom)|(?:ship|deliver) to (?:the us|usa|uk|europe))\b/u.test(question)) {
    return { text: "Bastah Mart shows delivery to eligible addresses in Saudi Arabia. Don’t assume that a stall can ship internationally; contact the stall before ordering, or check whether local pickup is offered.", links: [shipping, shops] };
  }
  if (/\b(return|returns|refund|refunds|cancel|cancellation|damaged|wrong item)\b/u.test(question)) {
    return { text: "Contact the stall with your order number and what went wrong. Return and cancellation eligibility varies by item and order status. The policy explains what to do next; you can also choose Support here if you need help.", links: [link("/en/returns-policy", "Returns and cancellations")] };
  }
  if (/\b(track|tracking|order status|my order|where is my order)\b/u.test(question)) {
    return { text: "If you checked out as a guest, open the tracking link on your confirmation. If you signed in, open My account to see your order. Keep your order number handy if you need support.", links: [link("/en/account", "My account"), help] };
  }
  if (/\b(pick[ -]?up|collect|collection|in person)\b/u.test(question)) {
    return { text: "Some stalls offer collection from their location. Open the stall page, then check whether pickup appears during checkout before confirming your order. It’s not available from every stall.", links: [shops, shipping] };
  }
  if (/\b(deliver\w*|shipping|ship|hotel|address|timing|arrive)\b/u.test(question)) {
    return { text: "Delivery depends on the stall, items, and your address in Saudi Arabia. Check coverage, fees and the expected timing before you confirm, especially if you leave soon. If you’re staying at a hotel, first check whether the hotel accepts deliveries.", links: [shipping, shops] };
  }
  if (/\b(pay\w*|visa|mastercard|mada|cash|card|bank transfer|apple pay|sar|riyals)\b/u.test(question)) {
    return { text: "Prices are shown in Saudi riyals (SAR). Payment methods depend on the stall; checkout shows your available options and the total before you confirm. Never share card details or verification codes in chat.", links: [link("/en/payment-policy", "Payment options"), help] };
  }
  if (/\b(sell\w*|my own (?:shop|stall)|seller plans|subscription|daftari)\b/u.test(question)) {
    return { text: "Bastah Mart offers storefronts and seller tools, including Daftari, pricing and stock management. Check the plans page for what is available with each subscription.", links: [link("/en/pricing", "Seller plans")] };
  }
  const matchingCategories = [
    [/\b(dates|date fruit|qassim)\b/u, "dates", "Saudi dates"],
    [/\b(honey)\b/u, "honey", "Honey"],
    [/\b(oud|perfume|fragrance|incense|bakhoor)\b/u, "oud-perfumes", "Oud and perfumes"],
    [/\b(abaya|abayas|accessories)\b/u, "abayas-accessories", "Abayas and accessories"],
    [/\b(decor|décor|homeware|home goods)\b/u, "home-decor", "Home décor"],
  ] as const;
  const categories = matchingCategories.filter(([intent]) => intent.test(question));
  if (categories.length) {
    return {
      text: "These categories are a good starting point. Open a listing for the stall’s details, current availability, and any delivery or pickup options.",
      links: categories.map(([, slug, label]) => link(`/en/marketplace?view=products&category=${slug}`, label)),
    };
  }
  if (/\b(gift\w*|souvenir\w*|handmade|artisan\w*|craft\w*|sou[kq]|browse|shopping|tourist|visiting|visit|what is bastah)\b/u.test(question)) {
    return { text: "Explore goods from Saudi makers: dates and honey to share, oud and perfumes to try, or pieces for the home. Browse the stalls and check each item’s availability before making plans.", links: [shops, link("/en#categories", "Shop by category")] };
  }
  if (/^\s*(?:hi|hello|hey|good (?:morning|afternoon|evening)|thanks|thank you)[!.\s]*$/u.test(question)) {
    return { text: "Welcome to Bastah Mart! I can help you browse Saudi stalls, find gift ideas, and check how delivery, pickup or payment works.", links: [shops] };
  }
  return { text: "I don’t have a verified answer to that yet. I can help with gifts, stalls, delivery, pickup, payment, and returns. If you need a person to help, choose Support below.", links: [shops, help] };
}
