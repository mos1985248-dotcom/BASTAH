// Load explicitly via Node --require in an isolated local Next.js process.
// This fixture has no database, credentials, external services or write methods.
const assert = require("node:assert/strict");
const categories = [{ id: "fixture-cat", nameAr: "التمور", nameEn: "Fixture Dates", slug: "dates", image: null }];
const stalls = [{
  id: "fixture-stall", nameAr: "بسطة التمور للاختبار", nameEn: "Fixture Date Stall",
  slug: "fixture-date-stall", shortDesc: "وصف مخصص للاختبار", city: null,
  logo: "/demo-stalls/qassim/mark.webp", coverImage: "/demo-stalls/qassim/cover.webp",
  isVerified: false, avgRating: 0, totalReviews: 0,
}];
const plans = ["بداية", "نمو", "انطلاق", "ازدهار"].map((name, index) => ({
  plan: ["FREE", "STARTER", "GROWTH", "PRO"][index],
  nameAr: ["بسطة مارت ", "بسطة ", "بسطة مارت ", ""][index] + name,
  taglineAr: null, badgeAr: index === 2 ? "الأكثر شعبية" : null,
  priceMonthly: [0, 49, 99, 199][index], priceYearly: [0, 480, 960, 1920][index],
  maxProducts: [3, 20, 50, null][index], featuresAr: index === 2 ? ["جميع مزايا بسطة مارت نمو"] : ["متجر إلكتروني"],
  hasAIFeatures: index > 1, hasDaftari: index > 0, muniraTrialMessages: index === 0 ? 5 : 0,
  muniraMonthlyMessages: index > 1 ? 30 : 0, muniraMonthlyImages: index === 2 ? 50 : 0, hasCustomDomain: index > 1,
}));
const fixture = (rows) => {
  if (process.env.PUBLIC_PAGE_DB_FIXTURE_MODE === "error") throw new Error("Fixture read failed");
  return process.env.PUBLIC_PAGE_DB_FIXTURE_MODE === "empty" ? [] : rows;
};
const blogPosts = [
  { id: "fixture-published-post", slug: "fixture-platform-news", isPublished: true, titleAr: "خبر تجريبي", titleEn: "Fixture platform news", contentAr: "مقال للاختبار", contentEn: "Article for testing", category: "platform-news", coverImage: null },
  { id: "fixture-draft-post", slug: "fixture-draft", isPublished: false, titleAr: "مسودة تجريبية", titleEn: "Draft test article", contentAr: "", contentEn: "", category: "success-stories", coverImage: null },
];
const selectPublishedPosts = ({ where } = {}) => {
  if (process.env.PUBLIC_PAGE_DB_FIXTURE_BLOG !== "published") return [];
  assert.equal(where?.isPublished, true);
  return blogPosts.filter(post => post.isPublished && (!where.category || post.category === where.category));
};
globalThis.prisma = {
  blogPost: {
    async groupBy(options) { return selectPublishedPosts(options).map(({ category }) => ({ category })); },
    async findMany(options) { return selectPublishedPosts(options); },
    async count(options) { return selectPublishedPosts(options).length; },
  },
  product: { async findMany() { return []; } },
  category: { async findMany({ where }) {
    assert.deepEqual(where, { isActive: true, parentId: null });
    return fixture(categories);
  } },
  store: {
    async findMany({ where, take, orderBy }) {
      // The fixture intentionally publishes data only to the home walkway query.
      if (take !== 5) return [];
      assert.equal(where.status, "ACTIVE");
      assert.deepEqual(where.subscription.status.in, ["ACTIVE", "TRIAL", "GRACE_PERIOD"]);
      assert.deepEqual(orderBy, [{ isFeatured: "desc" }, { totalOrders: "desc" }]);
      return fixture(stalls);
    },
    async count() { return fixture(stalls).length; },
  },
  subscriptionPlanConfig: { async findMany({ where, orderBy }) {
    assert.deepEqual(where, { isActive: true });
    assert.deepEqual(orderBy, { priceMonthly: "asc" });
    return fixture(plans);
  } },
};
