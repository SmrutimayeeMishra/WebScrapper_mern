const router = require("express").Router();
const axios = require("axios");
const cheerio = require("cheerio");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const ScrapedData = require("../models/ScrapedData");

function validateUrl(value) {
  const parsed = new URL(value);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported");
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error("Local/private network addresses cannot be scraped");
  }
  return parsed.toString();
}

function resolveLink(href, baseUrl) {
  if (!href) return null;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return null;
  }
}

router.post("/", auth, async (req, res, next) => {
  try {
    const safeUrl = validateUrl(String(req.body.url || "").trim());
    const response = await axios.get(safeUrl, {
      timeout: 15000,
      maxContentLength: 3000000,
      headers: { "User-Agent": "WebScraper-MERN/1.0 educational project" }
    });
    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    if (!contentType.includes("text/html")) {
      return res.status(400).json({ message: "URL did not return an HTML page" });
    }
    const $ = cheerio.load(response.data);
    const description =
      $('meta[name="description"]').attr("content") ||
      $('meta[name="Description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      "";
    const headings = $("h1,h2,h3")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean)
      .slice(0, 50);
    const links = $("a[href]")
      .map((_, el) => resolveLink($(el).attr("href"), safeUrl))
      .get()
      .filter(Boolean)
      .slice(0, 100);

    const record = await ScrapedData.create({
      user: req.user.id,
      url: safeUrl,
      title: $("title").first().text().trim(),
      description: description.trim(),
      headings,
      links
    });
    res.status(201).json({ message: "Website scraped and saved", data: record });
  } catch (e) {
    if (e instanceof TypeError || /Only HTTP|Local\/private/.test(e.message)) {
      return res.status(400).json({ message: e.message || "Invalid URL" });
    }
    if (axios.isAxiosError(e)) {
      const status = e.response?.status;
      const detail = status ? `HTTP ${status}` : e.code || e.message;
      return res.status(502).json({ message: `Failed to fetch website (${detail})` });
    }
    next(e);
  }
});

router.get("/", auth, async (req, res, next) => {
  try {
    const records = await ScrapedData.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(100);
    res.json(records);
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", auth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid record ID" });
    }
    const deleted = await ScrapedData.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!deleted) return res.status(404).json({ message: "Record not found" });
    res.json({ message: "Record deleted" });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
