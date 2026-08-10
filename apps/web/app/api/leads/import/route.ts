import { NextRequest } from "next/server";
import { headers } from "next/headers";
import * as XLSX from "xlsx";
import { supabase } from "@outreach/database/client";
import { createLeadSchema } from "@outreach/shared";
import { resolveUser } from "@outreach/server/api-key-auth";
import type { ApiResponse } from "@outreach/shared";
import type { Database } from "@outreach/database";

type LeadInsert = Database["public"]["Tables"]["leads"]["Insert"];

const PLATFORM_VALUES = ["linkedin","twitter","instagram","github","website","referral","email","other"] as const;
const STATUS_VALUES = ["new","initiated","message_sent","viewed","responded","interested","meeting_scheduled","proposal_sent","negotiation","waiting","won","lost","ghosted","rejected","archived"] as const;
const PRIORITY_VALUES = ["low","medium","high","urgent"] as const;

function normalise(val: unknown): string {
  return String(val ?? "").trim();
}

function toValidEnum<T extends string>(val: string, allowed: readonly T[], fallback: T): T {
  const v = val.toLowerCase() as T;
  return allowed.includes(v) ? v : fallback;
}

export async function POST(request: NextRequest) {
  try {
    const headersList = await headers();
    const session = await resolveUser(headersList);
    if (!session) return Response.json({ success: false, error: "Unauthorized" } satisfies ApiResponse, { status: 401 });

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return Response.json({ success: false, error: "No file provided" } satisfies ApiResponse, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

    if (!rows.length) return Response.json({ success: false, error: "No rows found in file" } satisfies ApiResponse, { status: 400 });

    const inserts: LeadInsert[] = [];
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const raw = {
        name: normalise(r["name"] ?? r["Name"]),
        company: normalise(r["company"] ?? r["Company"]) || undefined,
        designation: normalise(r["designation"] ?? r["Designation"]) || undefined,
        industry: normalise(r["industry"] ?? r["Industry"]) || undefined,
        email: normalise(r["email"] ?? r["Email"]) || undefined,
        phone: normalise(r["phone"] ?? r["Phone"]) || undefined,
        location: normalise(r["location"] ?? r["Location"]) || undefined,
        bio: normalise(r["bio"] ?? r["Bio"]) || undefined,
        linkedin: normalise(r["linkedin"] ?? r["LinkedIn"]) || undefined,
        twitter: normalise(r["twitter"] ?? r["Twitter"]) || undefined,
        github: normalise(r["github"] ?? r["GitHub"]) || undefined,
        instagram: normalise(r["instagram"] ?? r["Instagram"]) || undefined,
        website: normalise(r["website"] ?? r["Website"]) || undefined,
        platform: toValidEnum(normalise(r["platform"] ?? r["Platform"]), PLATFORM_VALUES, "other"),
        status: toValidEnum(normalise(r["status"] ?? r["Status"]), STATUS_VALUES, "new"),
        priority: toValidEnum(normalise(r["priority"] ?? r["Priority"]), PRIORITY_VALUES, "medium"),
        tags: normalise(r["tags"] ?? r["Tags"]) ? normalise(r["tags"] ?? r["Tags"]).split(",").map((t) => t.trim()).filter(Boolean) : [],
        budget: r["budget"] ?? r["Budget"] ? Number(r["budget"] ?? r["Budget"]) || undefined : undefined,
      };

      const parsed = createLeadSchema.safeParse(raw);
      if (!parsed.success) {
        errors.push({ row: i + 2, error: parsed.error.issues[0]?.message ?? "Validation error" });
        continue;
      }

      inserts.push({
        user_id: session.id,
        name: parsed.data.name,
        company: parsed.data.company ?? null,
        designation: parsed.data.designation ?? null,
        industry: parsed.data.industry ?? null,
        email: parsed.data.email ?? null,
        phone: parsed.data.phone ?? null,
        location: parsed.data.location ?? null,
        bio: parsed.data.bio ?? null,
        linkedin: parsed.data.linkedin ?? null,
        twitter: parsed.data.twitter ?? null,
        github: parsed.data.github ?? null,
        instagram: parsed.data.instagram ?? null,
        website: parsed.data.website ?? null,
        platform: parsed.data.platform,
        status: parsed.data.status,
        priority: parsed.data.priority,
        response: "none",
        tags: parsed.data.tags,
        budget: parsed.data.budget ?? null,
      });
    }

    if (!inserts.length) {
      return Response.json({ success: false, error: "No valid rows to import", data: { errors } } satisfies ApiResponse, { status: 400 });
    }

    // Insert in batches of 50 — ignoreDuplicates skips constraint conflicts instead of aborting the batch
    let inserted = 0;
    for (let i = 0; i < inserts.length; i += 50) {
      const batch = inserts.slice(i, i + 50);
      const { data: inserted_rows, error } = await supabase
        .from("leads")
        .upsert(batch, { onConflict: "user_id,name", ignoreDuplicates: true })
        .select("id");
      if (error) throw error;
      inserted += inserted_rows?.length ?? 0;
    }

    return Response.json({
      success: true,
      message: `Imported ${inserted} lead${inserted !== 1 ? "s" : ""}${errors.length ? ` (${errors.length} row${errors.length !== 1 ? "s" : ""} skipped)` : ""}`,
      data: { inserted, skipped: errors.length, errors },
    } satisfies ApiResponse);
  } catch (error) {
    console.error("[leads/import] POST error:", error);
    return Response.json({ success: false, error: "Internal server error" } satisfies ApiResponse, { status: 500 });
  }
}
