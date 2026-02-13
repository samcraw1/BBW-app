// ============================================================
// CurvdUp - Verify Photo Edge Function
// Handles selfie verification flow. For MVP, accepts the selfie,
// stores it in a 'verifications' storage bucket, and marks the
// user as verified. In production, this would use AI-based face
// matching against profile photos.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { decode as base64Decode } from "https://deno.land/std@0.208.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type VerificationStatus = "pending" | "verified" | "rejected";

interface VerifyPhotoRequest {
  photo_uri: string; // base64-encoded image data or a data URI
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
    const body: VerifyPhotoRequest = await req.json();
    const { photo_uri } = body;

    if (!photo_uri) {
      return new Response(
        JSON.stringify({ error: "photo_uri is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check if the user already has a pending or completed verification
    const { data: existingVerification } = await supabaseAdmin
      .from("users")
      .select("is_verified")
      .eq("id", callerId)
      .single();

    if (existingVerification?.is_verified) {
      return new Response(
        JSON.stringify({
          status: "verified" as VerificationStatus,
          message: "Your profile is already verified",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Decode the photo data
    let photoBytes: Uint8Array;
    let contentType = "image/jpeg";

    if (photo_uri.startsWith("data:")) {
      // Handle data URI format: data:image/jpeg;base64,/9j/4AAQ...
      const matches = photo_uri.match(
        /^data:(image\/[a-zA-Z+]+);base64,(.+)$/
      );
      if (!matches) {
        return new Response(
          JSON.stringify({ error: "Invalid data URI format" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      contentType = matches[1];
      photoBytes = base64Decode(matches[2]);
    } else {
      // Assume raw base64 string
      try {
        photoBytes = base64Decode(photo_uri);
      } catch {
        return new Response(
          JSON.stringify({
            error:
              "Invalid photo_uri. Expected a base64-encoded string or data URI.",
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Determine file extension
    const extMap: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/heic": "heic",
    };
    const ext = extMap[contentType] || "jpg";

    // Upload the verification selfie to the 'verifications' bucket
    const storagePath = `${callerId}/verification_${Date.now()}.${ext}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("verifications")
      .upload(storagePath, photoBytes, {
        contentType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Verification photo upload error:", uploadError);

      // If the bucket doesn't exist, try to create it and retry
      if (
        uploadError.message.includes("not found") ||
        uploadError.message.includes("Bucket")
      ) {
        // Attempt to create the bucket
        await supabaseAdmin.storage.createBucket("verifications", {
          public: false,
          fileSizeLimit: 10485760, // 10MB
        });

        // Retry upload
        const { error: retryError } = await supabaseAdmin.storage
          .from("verifications")
          .upload(storagePath, photoBytes, {
            contentType,
            upsert: false,
          });

        if (retryError) {
          console.error("Retry upload error:", retryError);
          return new Response(
            JSON.stringify({ error: "Failed to upload verification photo" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      } else {
        return new Response(
          JSON.stringify({ error: "Failed to upload verification photo" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // ----------------------------------------------------------------
    // MVP: Auto-verify the user
    // In production, this would:
    //   1. Send the selfie to an AI face-matching service
    //   2. Compare against the user's profile photos
    //   3. Return "pending" while review is in progress
    //   4. A webhook/cron would update the status once verified
    // ----------------------------------------------------------------

    // For MVP, mark user as verified immediately
    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({
        is_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", callerId);

    if (updateError) {
      console.error("User verification update error:", updateError);
      return new Response(
        JSON.stringify({
          status: "pending" as VerificationStatus,
          message:
            "Photo uploaded successfully but verification status could not be updated. It will be reviewed manually.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        status: "verified" as VerificationStatus,
        message:
          "Verification complete! Your profile now shows a verified badge.",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Verify photo error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
