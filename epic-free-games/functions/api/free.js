const COUNTRY = "IN";
const FEED = `https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=${COUNTRY}&allowCountries=${COUNTRY}`;

function storeUrl(g) {
  const slug = [
    g.offerMappings?.[0]?.pageSlug,
    g.catalogNs?.mappings?.[0]?.pageSlug,
    g.productSlug?.replace(/\/home$/, ""),
  ].find(s => s && s !== "[]");
  if (!slug) return "https://store.epicgames.com/en-US/free-games";
  const type = g.offerType === "BUNDLE" ? "bundles" : "p";
  return `https://store.epicgames.com/en-US/${type}/${slug}`;
}

function pickImage(images = []) {
  for (const type of ["OfferImageWide", "DieselStoreFrontWide", "Thumbnail"]) {
    const hit = images.find(i => i.type === type);
    if (hit) return hit.url;
  }
  return images[0]?.url || "";
}

export function parseFeed(json, now = new Date()) {
  const elements = json?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(elements)) throw new Error("Feed format changed");

  return elements.flatMap(g => {
    const p = g.promotions;
    if (!p) return [];
    const offer = [...(p.promotionalOffers || []), ...(p.upcomingPromotionalOffers || [])]
      .flatMap(x => x.promotionalOffers || [])
      // 0 means you pay 0% of the price
      .filter(o => o.discountSetting?.discountPercentage === 0 && new Date(o.endDate) > now)
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0];
    if (!offer) return [];
    return [{
      title: g.title,
      description: g.description || "",
      image: pickImage(g.keyImages),
      url: storeUrl(g),
      price: g.price?.totalPrice?.originalPrice > 0 ? g.price.totalPrice.fmtPrice?.originalPrice : "",
      start: offer.startDate,
      end: offer.endDate,
    }];
  }).sort((a, b) => new Date(a.start) - new Date(b.start));
}

export async function onRequest() {
  try {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`Epic returned ${res.status}`);
    return Response.json(parseFeed(await res.json()), {
      headers: { "Cache-Control": "public, max-age=300" },
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 502 });
  }
}
