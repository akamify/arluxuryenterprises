import Products from "../../model/product.model.js";
import { buildProductSearchFilter, filterProductsByColorName, pickMatchedColor, parseSearchQuery } from "../../utils/search.js";
export const getProducts = async (_req, res) => {
  try {
    const products = await Products.find({ status: "published" })
      .populate({ path: "catagory_id", select: "name parent ancestors" })
      .sort({ product_id: -1 });
    res.status(200).json({ status: true, products });
  } catch (error) {
    console.error("getProducts error:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch products", error: error.message });
  }
};
export const searchProducts = async (req, res) => {
    try {
      const q = (req.query.q || "").toString().trim();
      if (!q) return res.status(200).json({ status: true, products: [], suggestions: [] });
      const parsed = parseSearchQuery(q);
      const categoryTokenMap = new Map();
      let fallbackCategoryIds = [];
      const { filter } = buildProductSearchFilter(q, {
        parsed,
        categoryTokenMap,
        fallbackCategoryIds,
      });
      if (filter.$and) filter.$and.push({ status: "published" });
      else filter.status = "published";
      let products = await Products.find(filter)
        .populate({ path: "catagory_id", select: "name parent ancestors" })
        .limit(50)
        .lean();
      if (parsed.colorNames?.length) {
        products = filterProductsByColorName(products, parsed.colorNames, parsed.colorHexes || []);
      }
      if (parsed.colorNames?.length || parsed.colorHexes?.length) {
        products = products.map((p) => ({
          ...p,
          matchedColor: pickMatchedColor(p, parsed.colorNames || [], parsed.colorHexes || []),
        }));
      }
      const suggestionsSet = new Set();
      products.forEach((p) => {
        const parts = `${p.name || ""} ${p.title || ""} ${p.catagory_id?.name || ""}`
          .split(/\s+/)
          .filter(Boolean);
        parts.forEach((w) => {
          if (w.toLowerCase().startsWith(q.toLowerCase())) suggestionsSet.add(w);
        });
      });
      res.status(200).json({
        status: true,
        products,
        suggestions: Array.from(suggestionsSet).slice(0, 15),
      });
    } catch (error) {
      console.error("searchProducts error:", error);
      res.status(500).json({ status: false, message: "Search failed" });
    }
  };
