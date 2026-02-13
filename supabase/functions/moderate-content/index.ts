// ============================================================
// CurvdUp - Moderate Content Edge Function
// Content moderation for uploaded photos.
// For MVP: auto-approves all photos with basic validation.
// In production, this would integrate with an AI moderation
// service (e.g., AWS Rekognition, Google Vision Safety, etc.).
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Allowed image MIME types
const ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

// Maximum file size: 10MB
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

interface ModerateContentRequest {
  photo_path: string; // storage path within the 'photos' bucket
  user_id: string;
}

interface ModerationResult {
  approved: boolean;
  reason?: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Validate method
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract and verify JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, supabaseServiceKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseAuth.auth.getUser(authHeader.replace("Bearer ", ""));

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const callerId = user.id;

    // Parse request body
    const body: ModerateContentRequest = await req.json();
    const { photo_path, user_id } = body;

    if (!photo_path) {
      return new Response(
        JSON.stringify({ error: "photo_path is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: "user_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Only the photo owner or an admin can request moderation
    // For now we allow the owner to trigger moderation on their own photos
    if (user_id !== callerId) {
      // Check if caller is an admin (future enhancement)
      // For now, reject non-owner moderation requests from regular users
      return new Response(
        JSON.stringify({ error: "You can only moderate your own photos" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the photo exists in the database
    const { data: photoRecord, error: photoError } = await supabaseAdmin
      .from("photos")
      .select("id, user_id, storage_path")
      .eq("storage_path", photo_path)
      .eq("user_id", user_id)
      .maybeSingle();

    if (photoError) {
      console.error("Photo lookup error:", photoError);
      return new Response(
        JSON.stringify({ error: "Failed to look up photo record" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!photoRecord) {
      return new Response(
        JSON.stringify({ error: "Photo not found in database" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ----------------------------------------------------------------
    // Step 1: Basic file validation via Storage metadata
    // ----------------------------------------------------------------

    // Download the file metadata / head to check content type and size
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from("photos")
      .download(photo_path);

    if (downloadError || !fileData) {
      console.error("Storage download error:", downloadError);
      return new Response(
        JSON.stringify({
          approved: false,
          reason: "Photo could not be retrieved from storage",
        } as ModerationResult),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check file size
    const fileSize = fileData.size;
    if (fileSize > MAX_FILE_SIZE_BYTES) {
      return new Response(
        JSON.stringify({
          approved: false,
          reason: `File size (${Math.round(fileSize / 1024 / 1024)}MB) exceeds maximum allowed size of ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB`,
        } as ModerationResult),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check content type
    const contentType = fileData.type;
    if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
      return new Response(
        JSON.stringify({
          approved: false,
          reason: `File type '${contentType}' is not allowed. Accepted types: JPEG, PNG, WebP, HEIC`,
        } as ModerationResult),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check minimum file size (likely corrupt or empty)
    if (fileSize < 1024) {
      return new Response(
        JSON.stringify({
          approved: false,
          reason: "File appears to be corrupt or empty (too small)",
        } as ModerationResult),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ----------------------------------------------------------------
    // Step 2: AI-based moderation (placeholder for production)
    //
    // In production, this section would:
    //   1. Send the image to an AI moderation API
    //      (AWS Rekognition DetectModerationLabels, Google Cloud
    //       Vision SafeSearch, or a service like Hive Moderation)
    //   2. Check for:
    //      - Explicit/adult content
    //      - Violence or graphic content
    //      - Hate symbols
    //      - Minors in suggestive contexts
    //      - Non-photo content (memes, screenshots, text-only images)
    //   3. Return rejected with a reason if any check fails
    //   4. Optionally flag borderline content for human review
    //
    // Example production implementation:
    //
    //   const moderationResponse = await fetch(MODERATION_API_URL, {
    //     method: "POST",
    //     headers: { "Authorization": `Bearer ${MODERATION_API_KEY}` },
    //     body: fileData,
    //   });
    //   const moderationResult = await moderationResponse.json();
    //
    //   if (moderationResult.is_explicit) {
    //     return { approved: false, reason: "Explicit content detected" };
    //   }
    // ----------------------------------------------------------------

    // MVP: Auto-approve the photo
    const result: ModerationResult = {
      approved: true,
    };

    // Optionally, you could store moderation results for audit purposes
    // This creates a log entry if a 'moderation_logs' table exists
    try {
      await supabaseAdmin.from("moderation_logs").insert({
        photo_id: photoRecord.id,
        user_id: user_id,
        photo_path: photo_path,
        approved: result.approved,
        reason: result.reason || null,
        moderation_source: "mvp_auto_approve",
        created_at: new Date().toISOString(),
      });
    } catch {
      // moderation_logs table may not exist yet -- that is fine, skip silently
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Moderate content error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
