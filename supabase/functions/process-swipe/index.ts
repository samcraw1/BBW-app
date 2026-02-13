// ============================================================
// CurvdUp - Process Swipe Edge Function
// Handles like/pass/super_like logic, checks for mutual match,
// enforces rate limits for free-tier users.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FREE_DAILY_LIKES = 10;
const FREE_DAILY_SUPER_LIKES = 1;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type SwipeAction = "like" | "pass" | "super_like";
type LikedContentType = "photo" | "prompt" | "profile";

interface SwipeRequest {
  swiped_id: string;
  action: SwipeAction;
  liked_content_type?: LikedContentType;
  liked_content_id?: string;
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

    // Parse and validate request body
    const body: SwipeRequest = await req.json();
    const { swiped_id, action, liked_content_type, liked_content_id } = body;

    if (!swiped_id) {
      return new Response(
        JSON.stringify({ error: "swiped_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!action || !["like", "pass", "super_like"].includes(action)) {
      return new Response(
        JSON.stringify({ error: "action must be 'like', 'pass', or 'super_like'" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (swiped_id === callerId) {
      return new Response(
        JSON.stringify({ error: "Cannot swipe on yourself" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Service role client for DB operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check if the caller has already swiped on this user
    const { data: existingSwipe } = await supabaseAdmin
      .from("swipes")
      .select("id")
      .eq("swiper_id", callerId)
      .eq("swiped_id", swiped_id)
      .maybeSingle();

    if (existingSwipe) {
      return new Response(
        JSON.stringify({ error: "You have already swiped on this user" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Rate limiting for free users (only for likes and super_likes)
    if (action === "like" || action === "super_like") {
      // Check if user is premium
      const { data: callerProfile } = await supabaseAdmin
        .from("users")
        .select("is_premium")
        .eq("id", callerId)
        .single();

      const isPremium = callerProfile?.is_premium === true;

      if (!isPremium) {
        // Count today's swipes
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayStartStr = todayStart.toISOString();

        if (action === "like") {
          const { count } = await supabaseAdmin
            .from("swipes")
            .select("id", { count: "exact", head: true })
            .eq("swiper_id", callerId)
            .in("action", ["like", "super_like"])
            .gte("created_at", todayStartStr);

          if ((count ?? 0) >= FREE_DAILY_LIKES) {
            return new Response(
              JSON.stringify({
                error: "Daily like limit reached",
                limit: FREE_DAILY_LIKES,
                upgrade_prompt: "Upgrade to Premium for unlimited likes!",
              }),
              { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }

        if (action === "super_like") {
          const { count } = await supabaseAdmin
            .from("swipes")
            .select("id", { count: "exact", head: true })
            .eq("swiper_id", callerId)
            .eq("action", "super_like")
            .gte("created_at", todayStartStr);

          if ((count ?? 0) >= FREE_DAILY_SUPER_LIKES) {
            return new Response(
              JSON.stringify({
                error: "Daily super like limit reached",
                limit: FREE_DAILY_SUPER_LIKES,
                upgrade_prompt: "Upgrade to Premium for more super likes!",
              }),
              { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }
      }
    }

    // Insert the swipe record
    const { error: swipeError } = await supabaseAdmin.from("swipes").insert({
      swiper_id: callerId,
      swiped_id: swiped_id,
      action,
      liked_content_type: liked_content_type || null,
      liked_content_id: liked_content_id || null,
    });

    if (swipeError) {
      console.error("Swipe insert error:", swipeError);
      return new Response(
        JSON.stringify({ error: "Failed to record swipe" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // For pass actions, no match check needed
    if (action === "pass") {
      return new Response(
        JSON.stringify({ matched: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check for mutual like (the other user has already liked/super_liked us)
    const { data: mutualSwipe } = await supabaseAdmin
      .from("swipes")
      .select("id, action")
      .eq("swiper_id", swiped_id)
      .eq("swiped_id", callerId)
      .in("action", ["like", "super_like"])
      .maybeSingle();

    if (!mutualSwipe) {
      // No mutual like yet
      return new Response(
        JSON.stringify({ matched: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mutual like found - create a match!
    // Ensure consistent ordering: smaller UUID first to prevent duplicate matches
    const user1 = callerId < swiped_id ? callerId : swiped_id;
    const user2 = callerId < swiped_id ? swiped_id : callerId;

    // Check if match already exists (defensive check)
    const { data: existingMatch } = await supabaseAdmin
      .from("matches")
      .select("id")
      .eq("user1_id", user1)
      .eq("user2_id", user2)
      .eq("is_active", true)
      .maybeSingle();

    if (existingMatch) {
      // Match already exists (race condition protection)
      return new Response(
        JSON.stringify({ matched: true, match_id: existingMatch.id }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create the match
    const { data: newMatch, error: matchError } = await supabaseAdmin
      .from("matches")
      .insert({
        user1_id: user1,
        user2_id: user2,
        matched_at: new Date().toISOString(),
        is_active: true,
      })
      .select("id")
      .single();

    if (matchError) {
      console.error("Match creation error:", matchError);
      // The swipe was recorded successfully, but match creation failed
      // Return matched: false rather than an error, to avoid confusing the client
      return new Response(
        JSON.stringify({ matched: false }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        matched: true,
        match_id: newMatch.id,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Process swipe error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
