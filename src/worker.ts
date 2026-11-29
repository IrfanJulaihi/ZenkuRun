export interface Env {
  DB: any;
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // D1 Database API Endpoints
    if (url.pathname.startsWith('/api/sync')) {
      if (request.method === 'GET') {
        try {
          if (!env.DB) {
            return new Response(
              JSON.stringify({ error: 'DB binding not found' }),
              { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
          }

          const activities = await env.DB.prepare('SELECT * FROM activities ORDER BY date DESC').all();
          const recovery = await env.DB.prepare('SELECT * FROM recovery_checkins ORDER BY date DESC').all();
          const shoes = await env.DB.prepare('SELECT * FROM running_shoes ORDER BY created_at DESC').all();
          const plans = await env.DB.prepare('SELECT * FROM weekly_plans ORDER BY week_start_date DESC LIMIT 1').all();

          return new Response(
            JSON.stringify({
              activities: activities.results || [],
              recovery: recovery.results || [],
              shoes: shoes.results || [],
              weeklyPlan: plans.results?.[0] || null,
            }),
            { headers: { 'Content-Type': 'application/json' } }
          );
        } catch (e: any) {
          return new Response(
            JSON.stringify({ error: e.message || 'D1 fetch failed' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }

      if (request.method === 'POST') {
        try {
          if (!env.DB) {
            return new Response(
              JSON.stringify({ error: 'DB binding not found' }),
              { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
          }

          const data = (await request.json()) as any;

          if (data.activity) {
            const a = data.activity;
            await env.DB.prepare(`
              INSERT INTO activities (id, date, distance_km, duration_seconds, workout_type, avg_heart_rate, max_heart_rate, effort, cadence, terrain, feeling, shoe_id, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                distance_km = excluded.distance_km,
                duration_seconds = excluded.duration_seconds,
                workout_type = excluded.workout_type,
                effort = excluded.effort,
                notes = excluded.notes,
                updated_at = datetime('now')
            `).bind(
              a.id, a.date, a.distanceKm, a.durationSeconds, a.workoutType,
              a.avgHeartRate || null, a.maxHeartRate || null, a.effort,
              a.cadence || null, a.terrain || null, a.feeling || null,
              a.shoeId || null, a.notes || null
            ).run();
          }

          if (data.recovery) {
            const r = data.recovery;
            await env.DB.prepare(`
              INSERT INTO recovery_checkins (id, date, sleep_hours, sleep_quality, muscle_soreness, soreness_areas, energy_level, mental_readiness, resting_heart_rate, readiness_score, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(date) DO UPDATE SET
                sleep_hours = excluded.sleep_hours,
                sleep_quality = excluded.sleep_quality,
                muscle_soreness = excluded.muscle_soreness,
                soreness_areas = excluded.soreness_areas,
                readiness_score = excluded.readiness_score,
                notes = excluded.notes
            `).bind(
              r.id, r.date, r.sleepHours, r.sleepQuality, r.muscleSoreness,
              JSON.stringify(r.sorenessAreas || []), r.energyLevel,
              r.mentalReadiness, r.restingHeartRate || null, r.readinessScore,
              r.notes || null
            ).run();
          }

          return new Response(
            JSON.stringify({ success: true, message: 'Saved to D1' }),
            { headers: { 'Content-Type': 'application/json' } }
          );
        } catch (e: any) {
          return new Response(
            JSON.stringify({ error: e.message || 'D1 save failed' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Serve static frontend assets for all other routes
    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
