const orsBaseUrl = "https://api.heigit.org/openrouteservice/v2/directions";
const supportedProfiles = ["driving-car", "foot-walking"] as const;
type TravelProfile = typeof supportedProfiles[number];
type Coordinate = [longitude: number, latitude: number];

type RouteRequest = {
  origin?: unknown;
  destination?: unknown;
  profile?: unknown;
};

type OrsGeoJsonResponse = {
  features?: Array<{
    geometry?: GeoJSON.LineString | GeoJSON.MultiLineString;
    properties?: { summary?: { distance?: number; duration?: number } };
  }>;
};

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

function isCoordinate(value: unknown): value is Coordinate {
  return Array.isArray(value)
    && value.length === 2
    && typeof value[0] === "number"
    && Number.isFinite(value[0])
    && value[0] >= -180
    && value[0] <= 180
    && typeof value[1] === "number"
    && Number.isFinite(value[1])
    && value[1] >= -90
    && value[1] <= 90;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 4_096) {
    return errorResponse(413, "request_too_large", "The route request is too large.");
  }

  let payload: RouteRequest;
  try {
    payload = await request.json() as RouteRequest;
  } catch {
    return errorResponse(400, "invalid_json", "Send a valid JSON route request.");
  }

  if (!isCoordinate(payload.origin) || !isCoordinate(payload.destination)) {
    return errorResponse(400, "invalid_coordinates", "Origin and destination must be [longitude, latitude] coordinates in WGS 84.");
  }

  if (payload.origin[0] === payload.destination[0] && payload.origin[1] === payload.destination[1]) {
    return errorResponse(400, "identical_points", "Choose different origin and destination points.");
  }

  if (typeof payload.profile !== "string" || !supportedProfiles.includes(payload.profile as TravelProfile)) {
    return errorResponse(400, "invalid_profile", "Choose either driving-car or foot-walking.");
  }

  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) {
    return errorResponse(503, "routing_not_configured", "Routing is unavailable until ORS_API_KEY is configured on the server.");
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${orsBaseUrl}/${payload.profile}/geojson`, {
      method: "POST",
      headers: {
        Authorization: apiKey,
        Accept: "application/geo+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        coordinates: [payload.origin, payload.destination],
        instructions: false,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return errorResponse(504, "routing_timeout", "The routing service took too long. Try again.");
    }
    return errorResponse(502, "routing_unavailable", "The routing service could not be reached. Try again.");
  }

  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) {
      return errorResponse(502, "routing_provider_auth_error", "The routing service rejected its server API key. Check ORS_API_KEY and confirm the key has Directions API access.");
    }
    if (upstream.status === 404) {
      return errorResponse(502, "route_not_found", "The routing service could not find a route for those points.");
    }
    if (upstream.status === 429) {
      return errorResponse(503, "routing_quota_exceeded", "The routing service rate limit or daily quota has been reached. Try again later.");
    }
    if (upstream.status >= 500) {
      return errorResponse(503, "routing_provider_unavailable", "The routing service is temporarily unavailable. Try again shortly.");
    }
    return errorResponse(502, "routing_provider_error", "The routing service rejected the request. Check the selected travel mode and points.");
  }

  let result: OrsGeoJsonResponse;
  try {
    result = await upstream.json() as OrsGeoJsonResponse;
  } catch {
    return errorResponse(502, "invalid_routing_response", "The routing service returned an unreadable response.");
  }

  const feature = result.features?.[0];
  const geometry = feature?.geometry;
  const summary = feature?.properties?.summary;
  const validGeometry = geometry?.type === "LineString" || geometry?.type === "MultiLineString";
  if (!geometry || !summary || !validGeometry || !Number.isFinite(summary.distance) || !Number.isFinite(summary.duration)) {
    return errorResponse(502, "invalid_routing_response", "The routing service returned an incomplete route.");
  }

  return Response.json({
    geometry,
    distance_m: summary.distance,
    duration_s: summary.duration,
  });
}

