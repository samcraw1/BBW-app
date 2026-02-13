// ============================================================
// CurvdUp - Discover Profiles Edge Function
// Returns paginated profiles matching user preferences,
// excluding swiped, blocked, reported, and banned users.
// Uses PostGIS for location-based filtering.
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MILES_TO_METERS = 1609.344;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface DiscoverRequest {
  latitude: number;
  longitude: number;
  max_distance: number; // miles
  min_age: number;
  max_age: number;
  gender_preference?: string[];
  page: number;
  limit: number;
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

    // Create a client with the user's JWT to verify identity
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
    const body: DiscoverRequest = await req.json();
    const {
      latitude,
      longitude,
      max_distance,
      min_age,
      max_age,
      gender_preference,
      page = 0,
      limit = 20,
    } = body;

    if (latitude == null || longitude == null) {
      return new Response(
        JSON.stringify({ error: "latitude and longitude are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (max_distance == null || max_distance <= 0) {
      return new Response(
        JSON.stringify({ error: "max_distance must be a positive number (miles)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (min_age == null || max_age == null || min_age < 18 || max_age < min_age) {
      return new Response(
        JSON.stringify({ error: "Invalid age range. min_age must be >= 18 and <= max_age." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Clamp limit to prevent abuse
    const safeLimit = Math.min(Math.max(1, limit), 50);
    const safeOffset = Math.max(0, page) * safeLimit;

    // Convert miles to meters for PostGIS ST_DWithin
    const maxDistanceMeters = max_distance * MILES_TO_METERS;

    // Use the service role client for the main query (bypasses RLS for the join logic)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate date boundaries for age filtering
    const today = new Date();
    const maxDob = new Date(
      today.getFullYear() - min_age,
      today.getMonth(),
      today.getDate()
    );
    const minDob = new Date(
      today.getFullYear() - max_age - 1,
      today.getMonth(),
      today.getDate()
    );

    const maxDobStr = maxDob.toISOString().split("T")[0];
    const minDobStr = minDob.toISOString().split("T")[0];

    // Build gender filter clause
    let genderFilter = "";
    if (gender_preference && gender_preference.length > 0) {
      const escaped = gender_preference.map((g) => `'${g.replace(/'/g, "")}'`).join(",");
      genderFilter = `AND u.gender IN (${escaped})`;
    }

    // Main discovery query using raw SQL via RPC for PostGIS support
    const { data: profiles, error: queryError } = await supabaseAdmin.rpc(
      "discover_profiles",
      {
        caller_id: callerId,
        caller_lat: latitude,
        caller_lon: longitude,
        max_dist_meters: maxDistanceMeters,
        min_dob: minDobStr,
        max_dob: maxDobStr,
        gender_pref: gender_preference && gender_preference.length > 0 ? gender_preference : null,
        result_limit: safeLimit,
        result_offset: safeOffset,
      }
    );

    // If the RPC function does not exist, fall back to a manual approach
    if (queryError && queryError.message.includes("does not exist")) {
      // Fallback: use individual queries without PostGIS
      return await fallbackDiscoverProfiles(
        supabaseAdmin,
        callerId,
        latitude,
        longitude,
        max_distance,
        minDobStr,
        maxDobStr,
        gender_preference || null,
        safeLimit,
        safeOffset
      );
    }

    if (queryError) {
      console.error("Discover profiles query error:", queryError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch profiles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch photos and prompts for each discovered profile
    const profileIds = (profiles || []).map((p: { id: string }) => p.id);

    if (profileIds.length === 0) {
      return new Response(
        JSON.stringify({ profiles: [], page, limit: safeLimit, total: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const [photosRes, promptsRes] = await Promise.all([
      supabaseAdmin
        .from("photos")
        .select("*")
        .in("user_id", profileIds)
        .order("position"),
      supabaseAdmin
        .from("prompts")
        .select("*")
        .in("user_id", profileIds)
        .order("position"),
    ]);

    const photosByUser = groupBy(photosRes.data || [], "user_id");
    const promptsByUser = groupBy(promptsRes.data || [], "user_id");

    // Assemble response
    const result = (profiles || []).map(
      (p: {
        id: string;
        name: string;
        date_of_birth: string;
        gender: string;
        bio: string;
        body_type: string;
        looking_for: string;
        city: string | null;
        is_verified: boolean;
        is_premium: boolean;
        last_active_at: string;
        created_at: string;
        distance_miles: number;
      }) => ({
        user: {
          id: p.id,
          name: p.name,
          date_of_birth: p.date_of_birth,
          gender: p.gender,
          bio: p.bio,
          body_type: p.body_type,
          looking_for: p.looking_for,
          city: p.city,
          is_verified: p.is_verified,
          is_premium: p.is_premium,
          last_active_at: p.last_active_at,
          created_at: p.created_at,
        },
        photos: photosByUser[p.id] || [],
        prompts: promptsByUser[p.id] || [],
        distance: Math.round(p.distance_miles * 10) / 10,
      })
    );

    return new Response(
      JSON.stringify({
        profiles: result,
        page,
        limit: safeLimit,
        total: result.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Discover profiles error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// ---- Fallback when the discover_profiles RPC is not yet deployed ----

async function fallbackDiscoverProfiles(
  supabaseAdmin: ReturnType<typeof createClient>,
  callerId: string,
  latitude: number,
  longitude: number,
  maxDistanceMiles: number,
  minDobStr: string,
  maxDobStr: string,
  genderPreference: string[] | null,
  limit: number,
  offset: number
) {
  // 1. Fetch IDs to exclude: already swiped, blocked (both directions), reported
  const [swipedRes, blockedByMeRes, blockedMeRes, reportedRes] = await Promise.all([
    supabaseAdmin
      .from("swipes")
      .select("swiped_id")
      .eq("swiper_id", callerId),
    supabaseAdmin
      .from("blocks")
      .select("blocked_id")
      .eq("blocker_id", callerId),
    supabaseAdmin
      .from("blocks")
      .select("blocker_id")
      .eq("blocked_id", callerId),
    supabaseAdmin
      .from("reports")
      .select("reported_id")
      .eq("reporter_id", callerId),
  ]);

  const excludeIds = new Set<string>([callerId]);
  (swipedRes.data || []).forEach((s: { swiped_id: string }) => excludeIds.add(s.swiped_id));
  (blockedByMeRes.data || []).forEach((b: { blocked_id: string }) => excludeIds.add(b.blocked_id));
  (blockedMeRes.data || []).forEach((b: { blocker_id: string }) => excludeIds.add(b.blocker_id));
  (reportedRes.data || []).forEach((r: { reported_id: string }) => excludeIds.add(r.reported_id));

  const excludeArray = Array.from(excludeIds);

  // 2. Query users with filters
  let query = supabaseAdmin
    .from("users")
    .select("*")
    .eq("is_banned", false)
    .gte("date_of_birth", minDobStr)
    .lte("date_of_birth", maxDobStr)
    .order("last_active_at", { ascending: false })
    .range(offset, offset + limit - 1);

  // Exclude already-swiped / blocked / self
  if (excludeArray.length > 0) {
    // Supabase doesn't have a direct NOT IN, but we can use .not with .in
    query = query.not("id", "in", `(${excludeArray.join(",")})`);
  }

  // Gender filter
  if (genderPreference && genderPreference.length > 0) {
    query = query.in("gender", genderPreference);
  }

  const { data: users, error: usersError } = await query;

  if (usersError) {
    console.error("Fallback users query error:", usersError);
    return new Response(
      JSON.stringify({ error: "Failed to fetch profiles" }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  // 3. Calculate distance client-side and filter by max_distance
  const profilesWithDistance = (users || [])
    .map((u: {
      id: string;
      name: string;
      date_of_birth: string;
      gender: string;
      bio: string;
      body_type: string;
      looking_for: string;
      location: { latitude: number; longitude: number } | null;
      city: string | null;
      is_verified: boolean;
      is_premium: boolean;
      last_active_at: string;
      created_at: string;
    }) => {
      let distance = 0;
      if (u.location && u.location.latitude && u.location.longitude) {
        distance = haversineDistanceMiles(
          latitude,
          longitude,
          u.location.latitude,
          u.location.longitude
        );
      }
      return { ...u, distance_miles: distance };
    })
    .filter((u: { distance_miles: number }) => u.distance_miles <= maxDistanceMiles);

  const profileIds = profilesWithDistance.map((p: { id: string }) => p.id);

  // 4. Fetch photos and prompts
  const [photosRes, promptsRes] = await Promise.all([
    profileIds.length > 0
      ? supabaseAdmin
          .from("photos")
          .select("*")
          .in("user_id", profileIds)
          .order("position")
      : Promise.resolve({ data: [] }),
    profileIds.length > 0
      ? supabaseAdmin
          .from("prompts")
          .select("*")
          .in("user_id", profileIds)
          .order("position")
      : Promise.resolve({ data: [] }),
  ]);

  const photosByUser = groupBy(photosRes.data || [], "user_id");
  const promptsByUser = groupBy(promptsRes.data || [], "user_id");

  const result = profilesWithDistance.map(
    (p: {
      id: string;
      name: string;
      date_of_birth: string;
      gender: string;
      bio: string;
      body_type: string;
      looking_for: string;
      city: string | null;
      is_verified: boolean;
      is_premium: boolean;
      last_active_at: string;
      created_at: string;
      distance_miles: number;
    }) => ({
      user: {
        id: p.id,
        name: p.name,
        date_of_birth: p.date_of_birth,
        gender: p.gender,
        bio: p.bio,
        body_type: p.body_type,
        looking_for: p.looking_for,
        city: p.city,
        is_verified: p.is_verified,
        is_premium: p.is_premium,
        last_active_at: p.last_active_at,
        created_at: p.created_at,
      },
      photos: photosByUser[p.id] || [],
      prompts: promptsByUser[p.id] || [],
      distance: Math.round(p.distance_miles * 10) / 10,
    })
  );

  return new Response(
    JSON.stringify({
      profiles: result,
      page: Math.floor(offset / limit),
      limit,
      total: result.length,
    }),
    {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}

// ---- Utility functions ----

function groupBy<T extends Record<string, unknown>>(
  arr: T[],
  key: string
): Record<string, T[]> {
  return arr.reduce((acc: Record<string, T[]>, item: T) => {
    const k = item[key] as string;
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {});
}

function haversineDistanceMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3958.8; // Earth radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(deg: number): number {
  return deg * (Math.PI / 180);
}
