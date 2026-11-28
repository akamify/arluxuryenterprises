import SizeGuide from "../../model/sizeGuide.model.js";
import { clearCache } from "../../utils/cache.js";

const DEFAULT_SIZE_GUIDE = {
  key: "default",
  title: "Product Guide",
  intro: "Use this guide to review product details, dosage guidance, storage notes, and safety information before ordering.",
  sections: [
    {
      heading: "How to Review",
      body: "Check expiry, net weight, dosage form, key ingredients, usage guidance, warnings, and storage details before placing your order.",
      table: { headers: [], rows: [] },
      order: 0,
    },
    {
      heading: "Product Details",
      body: "Use the table as a quick reference for medicine-related product information.",
      table: {
        headers: ["Detail", "Value", "Note"],
        rows: [
          ["Net weight", "As printed on label", "Check pack before use"],
          ["Dosage form", "As listed", "Follow product guidance"],
          ["Storage", "Cool and dry place", "Keep away from direct sunlight"],
        ],
      },
      order: 1,
    },
    {
      heading: "Safety Notes",
      body: "Review all label information before use and contact support for order or product-detail questions.",
      table: {
        headers: ["Point", "Guidance", "Remark"],
        rows: [
          ["Expiry", "Check before use", "Do not use expired product"],
          ["Seal", "Use only if intact", "Report damaged packaging"],
        ],
      },
      order: 2,
    },
  ],
};

const cleanStringArray = (value, limit) =>
  (Array.isArray(value) ? value : [])
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(0, limit);

const normalizeSections = (sections) =>
  (Array.isArray(sections) ? sections : [])
    .slice(0, 20)
    .map((section, index) => {
      const headers = cleanStringArray(section?.table?.headers, 8);
      const rows = (Array.isArray(section?.table?.rows) ? section.table.rows : [])
        .slice(0, 30)
        .map((row) => cleanStringArray(row, 8));

      return {
        heading: String(section?.heading || "").trim().slice(0, 80),
        body: String(section?.body || "").trim().slice(0, 3000),
        table: { headers, rows },
        order: Number.isFinite(Number(section?.order)) ? Number(section.order) : index,
      };
    })
    .filter((section) => section.heading);

const ensureSizeGuide = async () => {
  const existing = await SizeGuide.findOne({ key: "default" });
  if (existing) return existing;
  return SizeGuide.create(DEFAULT_SIZE_GUIDE);
};

export const getSizeGuideAdmin = async (_req, res) => {
  const guide = await ensureSizeGuide();
  res.status(200).json({ status: true, data: guide });
};

export const updateSizeGuideAdmin = async (req, res) => {
  const payload = {
    title: String(req.body?.title || "Product Guide").trim().slice(0, 120),
    intro: String(req.body?.intro || "").trim().slice(0, 2000),
    sections: normalizeSections(req.body?.sections),
    updatedBy: req.admin?._id || null,
  };

  if (!payload.title) return res.status(400).json({ status: false, message: "Title is required." });
  if (!payload.sections.length) {
    return res.status(400).json({ status: false, message: "Add at least one product guide section." });
  }

  const guide = await SizeGuide.findOneAndUpdate(
    { key: "default" },
    { $set: payload, $setOnInsert: { key: "default" } },
    { returnDocument: "after", upsert: true, runValidators: true },
  );

  clearCache("publicSizeGuide");
  res.status(200).json({ status: true, data: guide });
};
