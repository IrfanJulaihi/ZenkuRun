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

          // 1. Batch Sync: Activities (with fallback if location column was not yet added)
          const activitiesToSave = Array.isArray(data.activities) ? data.activities : data.activity ? [data.activity] : [];
          for (const a of activitiesToSave) {
            try {
              await env.DB.prepare(`
                INSERT INTO activities (id, date, distance_km, duration_seconds, workout_type, location, avg_heart_rate, max_heart_rate, effort, cadence, terrain, feeling, shoe_id, notes, video_url)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                  distance_km = excluded.distance_km,
                  duration_seconds = excluded.duration_seconds,
                  workout_type = excluded.workout_type,
                  location = excluded.location,
                  avg_heart_rate = excluded.avg_heart_rate,
                  max_heart_rate = excluded.max_heart_rate,
                  effort = excluded.effort,
                  cadence = excluded.cadence,
                  terrain = excluded.terrain,
                  feeling = excluded.feeling,
                  shoe_id = excluded.shoe_id,
                  notes = excluded.notes,
                  video_url = CASE WHEN ? THEN excluded.video_url ELSE activities.video_url END,
                  updated_at = datetime('now')
              `).bind(
                a.id, a.date, a.distanceKm, a.durationSeconds, a.workoutType,
                a.location || null, a.avgHeartRate || null, a.maxHeartRate || null,
                a.effort, a.cadence || null, a.terrain || null, a.feeling || null,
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
                    avg_heart_rate = excluded.avg_heart_rate,
                    max_heart_rate = excluded.max_heart_rate,
                    effort = excluded.effort,
                    cadence = excluded.cadence,
                    terrain = excluded.terrain,
                    feeling = excluded.feeling,
                    shoe_id = excluded.shoe_id,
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

          // 2. Batch Sync: Running Shoes (with fallback if table was created before image_url column was added)
          const shoesToSave = Array.isArray(data.shoes) ? data.shoes : data.shoe ? [data.shoe] : [];
          for (const s of shoesToSave) {
            try {
              // Try inserting with image_url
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
              // If image_url column doesn't exist yet on the user's D1 instance, fallback to legacy schema seamlessly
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

          // 3. Batch Sync: Recovery Check-ins
          const recoveryToSave = Array.isArray(data.recovery) ? data.recovery : data.recoveryItem ? [data.recoveryItem] : [];
          for (const r of recoveryToSave) {
            await env.DB.prepare(`
              INSERT INTO recovery_checkins (id, date, sleep_hours, sleep_quality, muscle_soreness, soreness_areas, energy_level, mental_readiness, resting_heart_rate, readiness_score, notes)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(date) DO UPDATE SET
                sleep_hours = excluded.sleep_hours,
                sleep_quality = excluded.sleep_quality,
                muscle_soreness = excluded.muscle_soreness,
                soreness_areas = excluded.soreness_areas,
                energy_level = excluded.energy_level,
                mental_readiness = excluded.mental_readiness,
                resting_heart_rate = excluded.resting_heart_rate,
                readiness_score = excluded.readiness_score,
                notes = excluded.notes
            `).bind(
              r.id, r.date, r.sleepHours, r.sleepQuality, r.muscleSoreness,
              JSON.stringify(r.sorenessAreas || []), r.energyLevel,
              r.mentalReadiness, r.restingHeartRate || null, r.readinessScore,
              r.notes || null
            ).run();
          }

          // 4. Batch Sync: Weekly Plan
          if (data.weeklyPlan) {
            const p = data.weeklyPlan;
            await env.DB.prepare(`
              INSERT INTO weekly_plans (id, week_start_date, name, focus, workouts)
              VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                focus = excluded.focus,
                workouts = excluded.workouts,
                updated_at = datetime('now')
            `).bind(
              p.id, p.weekStartDate, p.name, p.focus, JSON.stringify(p.workouts || [])
            ).run();
          }

          return new Response(
            JSON.stringify({
              success: true,
              message: 'Successfully synced with Cloudflare D1',
              activitiesSaved: activitiesToSave.length,
              shoesSaved: shoesToSave.length,
              recoverySaved: recoveryToSave.length,
            }),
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
