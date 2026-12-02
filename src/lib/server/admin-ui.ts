import "server-only";

import { adminPath } from "@/config/site";
import {
  contentFields,
  contentGroups,
  imageSlots,
  seoFields,
  type SeoPage,
  seoPages,
} from "@/content/cms-model";
import type { Locale } from "@/i18n/locales";
import type { loadCms, MediaItem } from "@/lib/server/cms-store";

export const tabs = {
  content: "Content",
  seo: "SEO center",
  media: "Media",
  leads: "Leads",
} as const;
export type AdminTab = keyof typeof tabs;
type Cms = Awaited<ReturnType<typeof loadCms>>;

export const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ] ?? ch,
  );

export function panel(
  tab: AdminTab,
  heading: string,
  description: string,
  body: string,
  notice = "",
) {
  const nav = Object.entries(tabs)
    .map(
      ([key, label]) =>
        `<a href="${adminPath}?tab=${key}"${tab === key ? ' aria-current="page"' : ""}>${label}</a>`,
    )
    .join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(tabs[tab])} | Atomy Bangladesh</title><style>
  :root{color-scheme:light;font:15px system-ui,sans-serif;color:#132e4b;background:#edf4fa}
  *{box-sizing:border-box}body{margin:0}a{color:#0b5796}button,input,select,textarea{font:inherit}
  .shell{display:grid;grid-template-columns:224px minmax(0,1fr);min-height:100dvh}.side{padding:30px 18px;background:#092b4d;color:#eef9ff}
  .identity{margin:0 0 34px 8px;font-size:1.25rem;font-weight:750;line-height:1.3}.identity small{display:block;color:#9fc6e8;font-size:.75rem;font-weight:550;margin-top:6px}
  .side nav{display:grid;gap:6px}.side a{display:block;border-radius:9px;padding:12px;color:#d9edff;text-decoration:none;font-weight:650}.side a[aria-current=page],.side a:hover{background:#1b4b76;color:white}
  main{width:100%;max-width:1350px;padding:clamp(20px,4vw,60px);min-width:0}.top{display:flex;align-items:start;justify-content:space-between;gap:18px;margin-bottom:25px}.top h1{margin:0;font-size:clamp(1.7rem,3vw,2.5rem);letter-spacing:-.04em}.top p{margin:8px 0 0;color:#526b81}
  h2{font-size:1.2rem;margin:0 0 10px}h3{font-size:1rem;margin:0 0 10px}p{line-height:1.55}.muted{color:#526b81}.card{background:#fff;border:1px solid #d3e2ef;border-radius:16px;padding:clamp(15px,2vw,25px);margin-bottom:16px;box-shadow:0 9px 28px #123f6410}
  .row,.filters,.pager{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin:14px 0}.wide{grid-column:1/-1}
  label{display:grid;gap:6px;font-weight:650}small{color:#567089;line-height:1.4}input,select,textarea{width:100%;min-height:40px;padding:8px 10px;border:1px solid #aec6da;border-radius:8px;color:#132e4b;background:#fbfdff}
  textarea{resize:vertical;line-height:1.45}button,.btn{display:inline-flex;align-items:center;justify-content:center;min-height:39px;padding:8px 13px;border:1px solid #0b5796;border-radius:8px;background:#0b5796;color:#fff;font-weight:680;text-decoration:none;cursor:pointer;white-space:nowrap}.btn.secondary,button.secondary{background:#fff;color:#0b5796;border-color:#b6cde0}
  .danger{background:#fff;color:#a02837;border-color:#e3bdc2}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:3px solid #1984ca;outline-offset:2px}
  .notice{background:#e5f2ff;border:1px solid #a7ceed;border-radius:10px;padding:12px 15px;margin-bottom:18px}.notice.error{background:#fff1f1;border-color:#e7b5be}
  .media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}.asset{border:1px solid #d5e4ee;border-radius:12px;padding:12px;min-width:0}.asset form{display:grid;gap:9px}.asset img,.slot img,.share-preview img{display:block;width:100%;height:130px;object-fit:contain;background:#f0f6fc;border-radius:8px;margin-bottom:10px}.slot img{height:82px}.inline{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .table{overflow:auto}table{border-collapse:collapse;width:100%;text-align:left}th,td{padding:11px 9px;border-bottom:1px solid #e1ebf4;min-width:105px}th{background:#f0f7fc;font-size:.85rem}.pager{margin-top:14px;align-items:center}
  dl{margin:0;display:grid;grid-template-columns:minmax(100px,.56fr) 1.44fr;gap:0 15px}dt,dd{margin:0;padding:8px 0;border-bottom:1px solid #e4edf5;overflow-wrap:anywhere}dt{font-weight:700}dd{color:#405975}
  @media(max-width:760px){.shell{display:block}.side{padding:16px}.identity{margin:0 0 10px}.side nav{display:flex;flex-wrap:wrap}.side nav a{padding:8px}.top{flex-wrap:wrap}}
  </style></head><body><div class="shell"><aside class="side"><p class="identity">Atomy Bangladesh<small>Administration</small></p><nav aria-label="Admin sections">${nav}</nav></aside><main><header class="top"><div><h1>${escape(heading)}</h1><p>${escape(description)}</p></div><a class="btn secondary" href="/en" target="_blank" rel="noopener noreferrer">Open website ↗</a></header>${notice}${body}</main></div></body></html>`;
}

export const hidden = (name: string, value: string) =>
  `<input type="hidden" name="${escape(name)}" value="${escape(value)}">`;

function languageLinks(tab: "content" | "seo", locale: Locale, group: string) {
  const query = tab === "content" ? "group" : "page";
  return `<div class="inline" aria-label="Language">${(["en", "bn"] as const)
    .map(
      (lang) =>
        `<a class="btn${locale === lang ? "" : " secondary"}" href="${adminPath}?tab=${tab}&lang=${lang}&${query}=${encodeURIComponent(group)}"${locale === lang ? ' aria-current="true"' : ""}>${lang === "en" ? "English" : "বাংলা"}</a>`,
    )
    .join("")}</div>`;
}

function mediaSelect(name: string, media: MediaItem[], selected?: string) {
  return `<select name="${escape(name)}"><option value="">Use website default</option>${media
    .map(
      (image) =>
        `<option value="${image.id}"${image.id === selected ? " selected" : ""}>${escape(image.filename)} · ${image.width} × ${image.height}</option>`,
    )
    .join("")}</select>`;
}

function preview(image?: MediaItem | null) {
  return image
    ? `<img src="${adminPath}?asset=${escape(image.id)}" alt="${escape(image.alt)}" loading="lazy">`
    : "";
}

export function contentPanel(
  locale: Locale,
  group: keyof typeof contentGroups,
  cms: Cms,
  media: MediaItem[],
) {
  const sections = Object.entries(contentGroups)
    .map(
      ([key, label]) =>
        `<option value="${key}"${key === group ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  const fields = Object.entries(contentFields(locale, group))
    .map(([key, fallback]) => {
      const name = `copy:${key}`;
      const title = key
        .split(".")
        .slice(1)
        .join(" › ")
        .replace(/([a-z])([A-Z])/g, "$1 $2");
      const value = cms.text[key];
      return `<label>${escape(title)}${
        fallback.length > 70
          ? `<textarea name="${escape(name)}" maxlength="3000" rows="3" placeholder="${escape(fallback)}">${escape(value ?? "")}</textarea>`
          : `<input name="${escape(name)}" maxlength="3000" value="${escape(value ?? "")}" placeholder="${escape(fallback)}">`
      }</label>`;
    })
    .join("");
  return `<section class="card"><div class="row">${languageLinks("content", locale, group)}
    <form class="row" method="get" action="${adminPath}">${hidden("tab", "content")}${hidden("lang", locale)}<label>Section<select name="group">${sections}</select></label><button class="secondary">Open section</button></form></div>
    <p class="muted">Empty fields use the built-in copy shown as a placeholder.</p>
    <form method="post" action="${adminPath}">${hidden("action", "content")}${hidden("lang", locale)}${hidden("group", group)}
      <div class="fields">${fields}</div><button>Save content</button></form></section>
    <section class="card"><h2>Website images</h2><p class="muted">Select an image from the <a href="${adminPath}?tab=media">media library</a> for any location. Selections apply to both languages.</p>
    <form method="post" action="${adminPath}">${hidden("action", "images")}${hidden("lang", locale)}${hidden("group", group)}
      <div class="fields">${Object.entries(imageSlots)
        .map(
          ([key, label]) =>
            `<label class="slot">${label}${preview(cms.images[key])}${mediaSelect(`image:${key}`, media, cms.images[key]?.id)}</label>`,
        )
        .join("")}</div><button>Save images</button></form></section>`;
}

export function seoPanel(
  locale: Locale,
  page: SeoPage,
  cms: Cms,
  media: MediaItem[],
) {
  const entry = cms.seo[page];
  return `<section class="card"><div class="row">${languageLinks("seo", locale, page)}
    <form class="row" method="get" action="${adminPath}">${hidden("tab", "seo")}${hidden("lang", locale)}<label>Page<select name="page">${Object.entries(
      seoPages,
    )
      .map(
        ([key, label]) =>
          `<option value="${key}"${key === page ? " selected" : ""}>${label}</option>`,
      )
      .join(
        "",
      )}</select></label><button class="secondary">Open page</button></form></div>
    <form method="post" action="${adminPath}">${hidden("action", "seo")}${hidden("lang", locale)}${hidden("page", page)}
    <div class="fields">${Object.entries(seoFields)
      .map(([key, label]) => {
        const value = escape(
          entry?.settings[key as keyof typeof seoFields] ?? "",
        );
        const type = key === "canonical" || key === "ogUrl" ? "url" : "text";
        if (key === "twitterCard")
          return `<label>${label}<select name="${key}"><option value="">Default</option>${["summary", "summary_large_image"].map((option) => `<option${value === option ? " selected" : ""}>${option}</option>`).join("")}</select></label>`;
        return `<label>${label}${key.toLowerCase().includes("description") ? `<textarea name="${key}" maxlength="3000" rows="3">${value}</textarea>` : `<input type="${type}" name="${key}" value="${value}" maxlength="3000">`}</label>`;
      })
      .join(
        "",
      )}<label class="share-preview">Social share image${preview(entry?.image)}${mediaSelect("image", media, entry?.image?.id)}</label>
    <label class="wide">Additional meta tags<textarea name="additional" rows="5" maxlength="12000" placeholder='{"example-tag":"value"}'>${escape(entry?.settings.additional && Object.keys(entry.settings.additional).length ? JSON.stringify(entry.settings.additional, null, 2) : "")}</textarea><small>Enter a JSON object with tag names and string contents. Use the dedicated fields above for standard tags.</small></label></div><button>Save metadata</button></form></section>`;
}

export function mediaPanel(media: MediaItem[]) {
  return `<section class="card"><h2>Upload an image</h2><form class="row" method="post" action="${adminPath}" enctype="multipart/form-data">
    ${hidden("action", "upload")}<label>Image file<input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" required><small>Up to 3 MB. Uploaded files are converted to WebP.</small></label>
    <label>Alt text<input name="alt" maxlength="500"></label><button>Upload image</button></form></section>
    <section class="card"><h2>Media library</h2><p class="muted">Choose these images in Content or the SEO center.</p><div class="media-grid">${
      media
        .map(
          (
            image,
          ) => `<article class="asset">${preview(image)}<small>${image.width} × ${image.height}</small>
      <form method="post" action="${adminPath}">${hidden("action", "media-edit")}${hidden("id", image.id)}<label>Name<input name="filename" required maxlength="180" value="${escape(image.filename)}"></label>
      <label>Alt text<input name="alt" maxlength="500" value="${escape(image.alt)}"></label><button class="secondary">Save image details</button></form>
      <form method="post" action="${adminPath}" style="margin-top:8px">${hidden("action", "media-delete")}${hidden("id", image.id)}<button class="danger">Delete unused image</button></form></article>`,
        )
        .join("") || "<p>No images uploaded yet.</p>"
    }</div></section>`;
}
