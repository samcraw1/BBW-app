// ============================================================
// CurvdUp - Delete Account Edge Function
// Permanently deletes the authenticated user, their profile data,
// photos, swipes, matches, and messages.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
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
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // ON DELETE CASCADE on photos/prompts/messages (via match cascade) handles
    // most data. Swipes, matches, reports, blocks reference users without
    // cascade — clean up explicitly.
    const userId = user.id;

    await supabaseAdmin.from("messages")
      .delete()
      .eq("sender_id", userId);
    await supabaseAdmin.from("matches")
      .delete()
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`);
    await supabaseAdmin.from("swipes")
      .delete()
      .or(`swiper_id.eq.${userId},swiped_id.eq.${userId}`);
    await supabaseAdmin.from("blocks")
      .delete()
      .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
    await supabaseAdmin.from("reports")
      .delete()
      .or(`reporter_id.eq.${userId},reported_id.eq.${userId}`);

    // Profile row (cascades to photos, prompts).
    await supabaseAdmin.from("users").delete().eq("id", userId);

    // Auth record last.
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error("Auth deletion error:", deleteError);
      return new Response(
        JSON.stringify({ error: "Failed to delete auth user" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Delete account error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
