// Cloudflare Pages Function: Full-stack API with D1 Database Binding
interface Env {
  DB: any; // Cloudflare D1Database
}

// GET /api/sync - Retrieve all runner data from D1
export const onRequestGet = async (context: { env: Env }) => {
  const { env } = context;

  if (!env.DB) {
    return new Response(
      JSON.stringify({ error: 'D1 Database binding not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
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
      {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to fetch from D1' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

// POST /api/sync - Save runner data to D1
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;

  if (!env.DB) {
    return new Response(
      JSON.stringify({ error: 'D1 Database binding not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const data = await request.json() as any;

    // Batch or upsert if data is provided
    if (data.shoes) {
      const shoesToSave = Array.isArray(data.shoes) ? data.shoes : [data.shoes];
      for (const s of shoesToSave) {
        try {
          await env.DB.prepare(`
            INSERT INTO running_shoes (id, name, brand, max_mileage_km, initial_mileage_km, is_default, is_retired, image_url, purchase_date, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              name = excluded.name,
              brand = excluded.brand,
              max_mileage_km = excluded.max_mileage_km,
              initial_mileage_km = excluded.initial_mileage_km,
              is_default = excluded.is_default,
              is_retired = excluded.is_retired,
              image_url = excluded.image_url,
              purchase_date = excluded.purchase_date,
              notes = excluded.notes,
              updated_at = datetime('now')
          `).bind(
            s.id, s.name, s.brand, s.maxMileageKm, s.initialMileageKm || 0,
            s.isDefault ? 1 : 0, s.isRetired ? 1 : 0, s.imageUrl || null,
            s.purchaseDate || null, s.notes || null
          ).run();
        } catch (shoeErr: any) {
          if (shoeErr?.message?.includes('no column named image_url')) {
            await env.DB.prepare(`
              INSERT INTO running_shoes (id, name, brand, max_mileage_km, initial_mileage_km, is_default, is_retired, purchase_date, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                brand = excluded.brand,
                max_mileage_km = excluded.max_mileage_km,
                initial_mileage_km = excluded.initial_mileage_km,
                is_default = excluded.is_default,
                is_retired = excluded.is_retired,
                purchase_date = excluded.purchase_date,
                notes = excluded.notes,
                updated_at = datetime('now')
            `).bind(
              s.id, s.name, s.brand, s.maxMileageKm, s.initialMileageKm || 0,
              s.isDefault ? 1 : 0, s.isRetired ? 1 : 0,
              s.purchaseDate || null, s.notes || null
            ).run();
          } else {
            throw shoeErr;
          }
        }
      }
    }

    if (data.activity) {
      const a = data.activity;
      try {
        await env.DB.prepare(`
          INSERT INTO activities (id, date, distance_km, duration_seconds, workout_type, location, avg_heart_rate, max_heart_rate, effort, cadence, terrain, feeling, shoe_id, notes, video_url)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            distance_km = excluded.distance_km,
            duration_seconds = excluded.duration_seconds,
            workout_type = excluded.workout_type,
            location = excluded.location,
            effort = excluded.effort,
            notes = excluded.notes,
            video_url = CASE WHEN ? THEN excluded.video_url ELSE activities.video_url END,
            updated_at = datetime('now')
        `).bind(
          a.id, a.date, a.distanceKm, a.durationSeconds, a.workoutType,
          a.location || null, a.avgHeartRate || null, a.maxHeartRate || null, a.effort,
          a.cadence || null, a.terrain || null, a.feeling || null,
          a.shoeId || null, a.notes || null, a.videoUrl ?? null, Object.hasOwn(a, "videoUrl") ? 1 : 0
        ).run();
      } catch (actErr: any) {
        if (actErr?.message?.includes('no column named location')) {
          await env.DB.prepare(`
            INSERT INTO activities (id, date, distance_km, duration_seconds, workout_type, avg_heart_rate, max_heart_rate, effort, cadence, terrain, feeling, shoe_id, notes, video_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              distance_km = excluded.distance_km,
              duration_seconds = excluded.duration_seconds,
              workout_type = excluded.workout_type,
              effort = excluded.effort,
              notes = excluded.notes,
              video_url = CASE WHEN ? THEN excluded.video_url ELSE activities.video_url END,
              updated_at = datetime('now')
          `).bind(
            a.id, a.date, a.distanceKm, a.durationSeconds, a.workoutType,
            a.avgHeartRate || null, a.maxHeartRate || null, a.effort,
            a.cadence || null, a.terrain || null, a.feeling || null,
            a.shoeId || null, a.notes || null, a.videoUrl ?? null, Object.hasOwn(a, "videoUrl") ? 1 : 0
          ).run();
        } else {
          throw actErr;
        }
      }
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
      JSON.stringify({ success: true, message: 'Synced to Cloudflare D1' }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to sync to D1' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
