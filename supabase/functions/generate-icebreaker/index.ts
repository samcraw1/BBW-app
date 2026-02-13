// ============================================================
// CurvdUp - Generate Icebreaker Edge Function
// Generates a contextual, flirty-but-respectful opening line
// using OpenAI API based on the target user's profile data.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FREE_DAILY_ICEBREAKERS = 3;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface IcebreakerRequest {
  match_id: string;
  target_user_id: string;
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
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiApiKey) {
      console.error("OPENAI_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Icebreaker service is not configured" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
    const body: IcebreakerRequest = await req.json();
    const { match_id, target_user_id } = body;

    if (!match_id || !target_user_id) {
      return new Response(
        JSON.stringify({ error: "match_id and target_user_id are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the match exists and involves the caller
    const { data: match, error: matchError } = await supabaseAdmin
      .from("matches")
      .select("id, user1_id, user2_id, is_active")
      .eq("id", match_id)
      .single();

    if (matchError || !match) {
      return new Response(
        JSON.stringify({ error: "Match not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (match.user1_id !== callerId && match.user2_id !== callerId) {
      return new Response(
        JSON.stringify({ error: "You are not part of this match" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!match.is_active) {
      return new Response(
        JSON.stringify({ error: "This match is no longer active" }),
        { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Rate limiting for free users
    const { data: callerProfile } = await supabaseAdmin
      .from("users")
      .select("is_premium, name")
      .eq("id", callerId)
      .single();

    const isPremium = callerProfile?.is_premium === true;
    let remainingUses = -1; // -1 means unlimited (premium)

    if (!isPremium) {
      // Count today's icebreaker messages sent by this user
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayStartStr = todayStart.toISOString();

      const { count } = await supabaseAdmin
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("sender_id", callerId)
        .eq("message_type", "ai_icebreaker")
        .gte("created_at", todayStartStr);

      const usedToday = count ?? 0;

      if (usedToday >= FREE_DAILY_ICEBREAKERS) {
        return new Response(
          JSON.stringify({
            error: "Daily icebreaker limit reached",
            limit: FREE_DAILY_ICEBREAKERS,
            remaining_uses: 0,
            upgrade_prompt: "Upgrade to Premium for unlimited icebreakers!",
          }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      remainingUses = FREE_DAILY_ICEBREAKERS - usedToday - 1; // -1 for this request
    }

    // Fetch target user's profile, prompts, and bio
    const [targetProfileRes, targetPromptsRes] = await Promise.all([
      supabaseAdmin
        .from("users")
        .select("name, bio, body_type, looking_for, gender, city")
        .eq("id", target_user_id)
        .single(),
      supabaseAdmin
        .from("prompts")
        .select("prompt_question, prompt_answer")
        .eq("user_id", target_user_id)
        .order("position"),
    ]);

    if (!targetProfileRes.data) {
      return new Response(
        JSON.stringify({ error: "Target user profile not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const targetProfile = targetProfileRes.data;
    const targetPrompts = targetPromptsRes.data || [];

    // Build the OpenAI prompt
    const promptContext = targetPrompts
      .map(
        (p: { prompt_question: string; prompt_answer: string }) =>
          `Q: "${p.prompt_question}" A: "${p.prompt_answer}"`
      )
      .join("\n");

    const systemPrompt = `You are a dating app icebreaker assistant for CurvdUp, a body-positive dating app.
Your job is to generate a single, creative opening message that:
- Is flirty but respectful and warm
- References something specific from the person's profile or prompt answers
- Is body-positive and confident in tone
- Feels natural and conversational, not canned
- Is 1-2 sentences max
- Does NOT use pickup lines, innuendo, or anything sexual
- Does NOT mention the app name or that you are an AI

Keep it light, fun, and genuine. The goal is to start a real conversation.`;

    const userPrompt = `Generate a single icebreaker message for ${callerProfile?.name || "me"} to send to this person:

Name: ${targetProfile.name}
Bio: ${targetProfile.bio || "(no bio)"}
Looking for: ${targetProfile.looking_for || "not specified"}
${targetProfile.city ? `City: ${targetProfile.city}` : ""}

Their prompt answers:
${promptContext || "(no prompts filled out)"}

Write ONLY the message text, nothing else.`;

    // Call OpenAI API
    const openaiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: 150,
          temperature: 0.9,
          top_p: 0.95,
        }),
      }
    );

    if (!openaiResponse.ok) {
      const errorBody = await openaiResponse.text();
      console.error("OpenAI API error:", openaiResponse.status, errorBody);
      return new Response(
        JSON.stringify({ error: "Failed to generate icebreaker" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const openaiData = await openaiResponse.json();
    const generatedMessage =
      openaiData.choices?.[0]?.message?.content?.trim() || "";

    if (!generatedMessage) {
      return new Response(
        JSON.stringify({ error: "Failed to generate icebreaker message" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Strip any surrounding quotes the model might add
    const cleanMessage = generatedMessage.replace(/^["']|["']$/g, "");

    return new Response(
      JSON.stringify({
        message: cleanMessage,
        remaining_uses: remainingUses,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Generate icebreaker error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
